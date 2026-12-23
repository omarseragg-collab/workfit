// Fitbit data through the Google Health API (the old Fitbit Web API is closed).
// Runs fully in the browser: Google sends a one-hour, read-only token back to this page. No server, no client secret.
import {get,mut,poke,addWeight,isDemo} from './store.js';
import {SPORTS,LIFTING} from './data.js';
import {toast} from './ui.js';
import * as C from './calc.js';

const API = 'https://health.googleapis.com/v4/users/me/dataTypes/', G = 'https://www.googleapis.com/auth/googlehealth.';
const SCOPE = ['activity_and_fitness','health_metrics_and_measurements','sleep'].map(s => G+s+'.readonly').join(' ');
const TK = 'repmap.token', ST = 'repmap.oauth';
const st = {busy:'',err:'',last:''};
export const status = () => st;
export const redirectUri = () => location.origin+location.pathname.replace(/index\.html$/,'');
const mem = (k,v) => { try { if (v===undefined) return JSON.parse(sessionStorage.getItem(k)); v===null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k,JSON.stringify(v)); } catch { return null; } };
const tok = () => { const t = mem(TK); return t && t.exp>Date.now()+3e4 ? t.v : null; };

function signIn(silent) {
  const state = crypto.randomUUID(); try { localStorage.setItem(ST,JSON.stringify({state,silent,at:Date.now()})); } catch {}
  const q = new URLSearchParams({client_id:get().fit.clientId,redirect_uri:redirectUri(),response_type:'token',scope:SCOPE,state,include_granted_scopes:'true',...(silent?{prompt:'none'}:{})});
  location.assign('https://accounts.google.com/o/oauth2/v2/auth?'+q);
}
const WHY = {access_denied:'Google sign-in was cancelled, or this account is not a test user in your Google Cloud project.'};
// Call once at start-up, before anything else reads the address.
export function boot() {
  const h = new URLSearchParams(location.hash.slice(1)); if (!h.has('state') || !(h.has('access_token') || h.has('error'))) return false;
  let w = null; try { w = JSON.parse(localStorage.getItem(ST)); localStorage.removeItem(ST); } catch {}
  history.replaceState(null,'',location.pathname+location.search+'#me');
  if (!w || w.state!==h.get('state') || Date.now()-w.at>36e5) { st.err = 'The Google sign-in did not match this device. Try again.'; return true; }
  if (h.has('error')) { if (w.silent) { signIn(false); return true; } st.err = WHY[h.get('error')]||'Google sign-in failed: '+h.get('error')+'. Check the setup steps.'; return true; }
  mem(TK,{v:h.get('access_token'),exp:Date.now()+(+h.get('expires_in')||3600)*1000}); setTimeout(sync,0); return true;
}
// Logging out only drops the sign-in held by this tab. Google still remembers the permission.
export const signOut = () => { mem(TK,null); };
export function forget() { const t = tok(); if (t) fetch('https://oauth2.googleapis.com/revoke?token='+encodeURIComponent(t),{method:'POST',mode:'no-cors'}).catch(() => {}); mem(TK,null); Object.assign(st,{busy:'',err:'',last:''}); }

async function call(path,body) {
  const r = await fetch(API+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+tok(),...(body?{'Content-Type':'application/json'}:{})},body:body&&JSON.stringify(body)});
  if (r.ok) return r.json(); const j = await r.json().catch(() => ({})); throw Object.assign(new Error((j.error && j.error.message)||'Google answered '+r.status),{code:r.status});
}
const cd = s => { const [year,month,day] = s.split('-').map(Number); return {date:{year,month,day}}; };
const ds = d => d && d.year ? d.year+'-'+C.pad(d.month)+'-'+C.pad(d.day) : null;
async function rollup(type,from,end,size) { const out = []; for (let a = from; a<end; a = C.add(a,size)) { const b = C.add(a,size)<end?C.add(a,size):end; let pageToken; do { const j = await call(type+'/dataPoints:dailyRollUp',{range:{start:cd(a),end:cd(b)},windowSizeDays:1,...(pageToken?{pageToken}:{})}); out.push(...(j.rollupDataPoints||[])); pageToken = j.nextPageToken; } while (pageToken); } return out.map(p => ({...p,day:ds(p.civilStartTime && p.civilStartTime.date)})).filter(p => p.day); }
async function points(type,filter,pageSize) { const out = []; let t = '', n = 0; do { const j = await call(type+'/dataPoints:reconcile?'+new URLSearchParams({filter,pageSize,...(t?{pageToken:t}:{})})); out.push(...(j.dataPoints||[])); t = j.nextPageToken; } while (t && ++n<20); return out; }
const localDay = (iv,k) => ds(iv['civil'+k+'Time'] && iv['civil'+k+'Time'].date) || C.iso(new Date(iv[k.toLowerCase()+'Time']));
const secs = d => parseFloat(d)||0;
const TYPE = Object.fromEntries(Object.entries(SPORTS).flatMap(([k,s]) => s.g.map(g => [g,k])));

// Refresh on opening the app, but only while Google's one-hour sign-in is still good: never redirect unasked.
export const auto = () => { const f = get().fit; if (f.clientId && tok() && Date.now()-f.last>9e5) sync(); };
export async function sync() {
  const f = get().fit; if (isDemo || st.busy || !f.clientId) return; st.err = '';
  if (!navigator.onLine) { st.err = 'You are offline. Try again when you have a connection.'; return poke(); }
  if (!tok()) return signIn(f.last>0);
  const t = C.today(), end = C.add(t,1), from = f.full ? C.add(C.iso(new Date(f.full)),-3) : C.add(t,-30), days = {}, put = (d,k,v) => { if (d && v>0) (days[d] = days[d]||{})[k] = v; }; st.busy = 'Getting your Fitbit data'; poke();
  const jobs = {
    steps:async () => (await rollup('steps',from,end,90)).forEach(p => put(p.day,'steps',+(p.steps||{}).countSum)),
    'zone minutes':async () => (await rollup('active-zone-minutes',from,end,90)).forEach(p => { const z = p.activeZoneMinutes||{}; put(p.day,'azm',(+z.sumInFatBurnHeartZone||0)+(+z.sumInCardioHeartZone||0)+(+z.sumInPeakHeartZone||0)); }),
    calories:async () => (await rollup('total-calories',from,end,14)).forEach(p => put(p.day,'kcal',Math.round((p.totalCalories||{}).kcalSum||0))),
    'resting heart rate':async () => (await points('daily-resting-heart-rate',`daily_resting_heart_rate.date >= "${from}"`,100)).forEach(p => { const r = p.dailyRestingHeartRate; r && put(ds(r.date),'rhr',+r.beatsPerMinute); }),
    sleep:async () => { const sum = {}; (await points('sleep',`sleep.interval.civil_end_time >= "${from}"`,25)).forEach(({sleep:s}) => { if (!s) return; const d = localDay(s.interval,'End'), m = +(s.summary||{}).minutesAsleep || (new Date(s.interval.endTime)-new Date(s.interval.startTime))/6e4; sum[d] = (sum[d]||0)+m; }); for (const d in sum) put(d,'sleep',Math.round(sum[d])); },
    weight:async () => { const l = await rollup('weight',from,end,90); mut(S => l.forEach(p => { const g = (p.weight||{}).weightGramsAvg; if (g>0 && !S.weights.some(w => w.date===p.day && !w.src)) addWeight(S,p.day,Math.round(g/100)/10,'fitbit'); })); },
    exercise:async () => { st.new = importEx((await points('exercise',`exercise.interval.civil_start_time >= "${from}"`,25)).filter(p => p.exercise)); },
  };
  st.new = 0; const names = Object.keys(jobs), res = await Promise.allSettled(names.map(n => jobs[n]())), bad = res.map((r,i) => r.status==='rejected' ? {n:names[i],e:r.reason} : null).filter(Boolean);
  st.busy = '';
  if (bad.some(b => b.e.code===401)) { mem(TK,null); st.err = 'Google signed you out. Tap Sync now to sign in again.'; return poke(); }
  if (bad.length===names.length) { st.err = bad[0].e.code===403 ? 'Google refused the request. Check that the Google Health API is enabled and that you ticked every box when signing in. Google said: '+bad[0].e.message : bad[0].e.code ? 'Sync failed. Google said: '+bad[0].e.message : 'Could not reach Google. Check your connection and try again.'; return poke(); }
  if (bad.length) st.err = `Synced, except ${bad.map(b => b.n).join(', ')}. Google said: ${bad[0].e.message}`;
  st.last = st.new ? `Last sync added ${st.new} ${st.new===1?'activity':'activities'}.` : '';
  mut(S => { for (const d in days) S.fit.days[d] = {...S.fit.days[d],...days[d]}; S.fit.last = Date.now(); if (!bad.length) S.fit.full = S.fit.last; });
  toast(st.new ? `Fitbit synced. ${st.new} new ${st.new===1?'activity':'activities'} added.` : 'Fitbit synced.');
}
// Matches recorded on the watch become activities. A match you already logged by hand is enriched, never duplicated.
export function importEx(list) {
  let added = 0; mut(S => { list.forEach(p => { const x = p.exercise, iv = x.interval, m = x.metricsSummary||{}, date = localDay(iv,'Start'), a0 = +new Date(iv.startTime), a1 = +new Date(iv.endTime), mins = Math.round((secs(x.activeDuration)||(a1-a0)/1000)/60), ext = p.dataPointName||iv.startTime;
    const info = Object.fromEntries(Object.entries({kcal:Math.round(m.caloriesKcal||0),hr:+m.averageHeartRateBeatsPerMinute,azm:+m.activeZoneMinutes}).filter(([,v]) => v>0));
    if (LIFTING.includes(x.exerciseType)) { const w = S.workouts.find(w => w.start<a1 && (w.end||w.start)>a0); if (w) Object.assign(w,info); return; }
    const sport = TYPE[x.exerciseType]; if (!sport || S.fit.gone.includes(ext)) return;
    const old = S.activities.find(a => a.ext===ext) || S.activities.find(a => !a.ext && a.date===date && a.sport===sport); if (old) { Object.assign(old,info,{ext}); return; }
    if (mins<(sport==='walking'?30:15)) return; const push = info.azm ? info.azm/mins : .8;
    S.activities.push({id:C.uid(),ext,src:'fitbit',date,sport,mins,level:push>1.2?2:push<.35?0:1,note:'',...info}); added++; }); S.activities.sort((a,b) => a.date.localeCompare(b.date)); });
  return added;
}
