// Everything the app knows before you use it: muscles, exercises, starter routines and sports.

// base = weekly working sets that count as "covered" when building muscle.
export const MUSCLES = {
  chest:{n:'Chest',base:10}, delts:{n:'Front and side delts',s:'Delts',base:10}, rear:{n:'Rear delts',base:6},
  biceps:{n:'Biceps',base:10}, triceps:{n:'Triceps',base:10}, forearms:{n:'Forearms',base:4},
  abs:{n:'Abs',base:6}, obliques:{n:'Obliques',base:4}, traps:{n:'Traps',base:6},
  upback:{n:'Upper back',base:8}, lats:{n:'Lats',base:10}, lowback:{n:'Lower back',base:4},
  glutes:{n:'Glutes',base:8}, quads:{n:'Quads',base:10}, hams:{n:'Hamstrings',s:'Hams',base:10},
  add:{n:'Adductors',base:4}, calves:{n:'Calves',base:8},
};
export const MIDS = Object.keys(MUSCLES);

export const LEVELS = [
  {k:.7,n:'Lighter',d:'About 7 sets a week for big muscles. Good in heavy match weeks.'},
  {k:1,n:'Standard',d:'About 10 sets a week for big muscles. A solid muscle-building base.'},
  {k:1.4,n:'Higher',d:'About 14 sets a week for big muscles. For when recovery is going well.'},
];

export const KIT = {bar:'Barbell',db:'Dumbbell',cable:'Cable',mach:'Machine',bw:'Bodyweight',kb:'Kettlebell'};

// id | name | kit | main muscles | helping muscles | rep range | rest seconds | mode (blank, bw, time)
const RAW = `
bench|Bench press|bar|chest|triceps,delts|6-8|150|
incbench|Incline bench press|bar|chest,delts|triceps|6-10|150|
dbbench|Dumbbell bench press|db|chest|triceps,delts|8-10|120|
incdb|Incline dumbbell press|db|chest|delts,triceps|8-10|120|
chestpress|Chest press machine|mach|chest|triceps,delts|8-12|90|
fly|Cable fly|cable|chest|delts|12-15|75|
pecdeck|Pec deck|mach|chest||12-15|75|
dbfly|Dumbbell fly|db|chest|delts|10-15|75|
dip|Dip|bw|chest,triceps|delts|6-12|120|bw
pushup|Push-up|bw|chest|triceps,delts,abs|10-20|75|bw
ohp|Overhead press|bar|delts|triceps,traps|6-10|150|
dbohp|Seated dumbbell press|db|delts|triceps|8-10|120|
arnold|Arnold press|db|delts|triceps|8-12|90|
shoulderpress|Shoulder press machine|mach|delts|triceps|8-12|90|
latraise|Lateral raise|db|delts|traps|12-15|60|
cablelat|Cable lateral raise|cable|delts||12-15|60|
frontraise|Front raise|db|delts|chest|12-15|60|
uprow|Upright row|cable|delts,traps|biceps|10-12|75|
rearfly|Rear delt fly|db|rear|upback|12-15|60|
revpec|Reverse pec deck|mach|rear|upback|12-15|60|
facepull|Face pull|cable|rear|upback,traps|12-15|60|
row|Barbell row|bar|upback,lats|biceps,rear,lowback,forearms|6-8|150|
dbrow|One-arm dumbbell row|db|lats,upback|biceps,rear,forearms|8-12|90|
tbar|T-bar row|mach|upback,lats|biceps,rear,lowback|8-10|120|
csrow|Chest-supported row|db|upback|lats,rear,biceps|8-12|90|
cablerow|Seated cable row|cable|upback,lats|biceps,rear|8-12|90|
pulldown|Lat pulldown|cable|lats|biceps,upback,forearms|8-12|90|
pullup|Pull-up|bw|lats|biceps,upback,forearms|6-10|120|bw
chinup|Chin-up|bw|lats,biceps|upback,forearms|6-10|120|bw
spull|Straight-arm pulldown|cable|lats|triceps,abs|12-15|75|
pullover|Dumbbell pullover|db|lats|chest,triceps|10-12|75|
shrug|Dumbbell shrug|db|traps|forearms|10-15|75|
bbshrug|Barbell shrug|bar|traps|forearms|8-12|90|
curl|Barbell curl|bar|biceps|forearms|8-12|75|
dbcurl|Dumbbell curl|db|biceps|forearms|10-12|75|
hammer|Hammer curl|db|biceps,forearms||10-12|75|
preacher|Preacher curl|mach|biceps|forearms|10-12|75|
inccurl|Incline dumbbell curl|db|biceps||10-12|75|
cablecurl|Cable curl|cable|biceps|forearms|10-15|60|
pushdown|Triceps pushdown|cable|triceps||10-12|60|
ohext|Overhead triceps extension|cable|triceps||10-12|75|
skull|Skull crusher|bar|triceps||8-12|75|
cgbench|Close-grip bench press|bar|triceps|chest,delts|6-10|120|
kickback|Triceps kickback|db|triceps||12-15|60|
wristcurl|Wrist curl|db|forearms||12-20|60|
farmer|Farmer's carry|db|forearms,traps|abs,obliques|30-45|90|time
squat|Back squat|bar|quads,glutes|add,lowback,hams|6-8|180|
frontsquat|Front squat|bar|quads|glutes,upback,abs|6-8|180|
hack|Hack squat|mach|quads|glutes,add|8-12|120|
goblet|Goblet squat|kb|quads|glutes,add,abs|10-12|90|
legpress|Leg press|mach|quads|glutes,add,hams|10-12|120|
legext|Leg extension|mach|quads||12-15|75|
split|Bulgarian split squat|db|quads,glutes|add,hams|8-12|90|
lunge|Walking lunge|db|quads,glutes|hams,add,calves|10-12|90|
stepup|Step-up|db|quads,glutes|hams|10-12|90|
deadlift|Deadlift|bar|hams,glutes,lowback|quads,traps,upback,forearms|4-6|180|
sumo|Sumo deadlift|bar|glutes,add,hams|quads,lowback,traps,forearms|4-6|180|
rdl|Romanian deadlift|bar|hams,glutes|lowback,forearms|8-10|120|
dbrdl|Dumbbell Romanian deadlift|db|hams,glutes|lowback,forearms|8-12|90|
goodam|Good morning|bar|hams,lowback|glutes|8-12|120|
legcurl|Lying leg curl|mach|hams|calves|10-12|75|
seatcurl|Seated leg curl|mach|hams||10-12|75|
nordic|Nordic curl|bw|hams|glutes|5-8|120|bw
hipthrust|Hip thrust|bar|glutes|hams,quads|8-12|120|
bridge|Glute bridge|bw|glutes|hams|12-20|60|bw
kickglute|Cable glute kickback|cable|glutes|hams|12-15|60|
abduct|Hip abduction machine|mach|glutes||12-15|60|
adduct|Hip adduction machine|mach|add||12-15|60|
copen|Copenhagen plank|bw|add|obliques|20-40|60|time
backext|Back extension|bw|lowback|glutes,hams|10-15|75|bw
calfstand|Standing calf raise|mach|calves||10-15|60|
calfseat|Seated calf raise|mach|calves||12-15|60|
calfpress|Leg press calf raise|mach|calves||12-15|60|
legraise|Hanging leg raise|bw|abs|obliques,forearms|10-15|60|bw
crunch|Cable crunch|cable|abs|obliques|10-15|60|
situp|Sit-up|bw|abs|obliques|12-20|60|bw
abwheel|Ab wheel rollout|bw|abs|lats,obliques|8-12|75|bw
plank|Plank|bw|abs|obliques|30-60|60|time
sideplank|Side plank|bw|obliques|abs|20-45|45|time
woodchop|Cable woodchop|cable|obliques|abs|12-15|60|
twist|Russian twist|bw|obliques|abs|15-20|60|bw
pallof|Pallof press|cable|obliques|abs|10-15|60|
swing|Kettlebell swing|kb|glutes,hams|lowback,delts,forearms|12-20|75|
clean|Power clean|bar|traps,glutes|quads,hams,upback,delts|3-5|180|
thruster|Thruster|bar|quads,delts|glutes,triceps|6-10|120|
`;
const spl = s => s ? s.split(',') : [];
export const LIB = RAW.trim().split('\n').map(l => {
  const [id,name,kit,p,s,r,rest,mode] = l.split('|'); const [lo,hi] = r.split('-').map(Number);
  return {id,name,kit,p:spl(p),s:spl(s),lo,hi,rest:+rest,mode:mode||''};
});

const it = s => s.trim().split(/\s+/).map(x => { const [ex,n] = x.split('*'); const e = LIB.find(l => l.id===ex); return {ex,sets:+n,lo:e.lo,hi:e.hi}; });
export const TEMPLATES = [
  {k:'upA',name:'Upper A',d:'Heavy press and row',items:it('bench*4 row*4 ohp*3 pulldown*3 latraise*3 pushdown*3 curl*3')},
  {k:'loA',name:'Lower A',d:'Squat focus',items:it('squat*4 rdl*3 legpress*3 legcurl*3 calfstand*4 legraise*3')},
  {k:'upB',name:'Upper B',d:'Incline, pull-ups and arms',items:it('incdb*4 pullup*4 cablerow*3 fly*3 facepull*3 cablelat*3 hammer*3 ohext*3')},
  {k:'loB',name:'Lower B',d:'Hinge and single-leg',items:it('deadlift*3 split*3 legext*3 seatcurl*3 adduct*2 calfseat*4 crunch*2 woodchop*3')},
  {k:'full1',name:'Full body A',d:'Squat, bench, row',items:it('squat*3 bench*3 row*3 latraise*3 legcurl*2 pushdown*2 plank*2')},
  {k:'full2',name:'Full body B',d:'Hinge, press, pull',items:it('rdl*3 ohp*3 pulldown*3 split*3 facepull*2 curl*3 calfstand*3')},
  {k:'push',name:'Push',d:'Chest, delts, triceps',items:it('bench*4 dbohp*3 incdb*3 latraise*4 pushdown*3 ohext*3')},
  {k:'pull',name:'Pull',d:'Back, rear delts, biceps',items:it('pullup*4 row*4 cablerow*3 facepull*3 shrug*3 curl*3 hammer*3')},
  {k:'legs',name:'Legs',d:'Quads, hamstrings, calves',items:it('squat*4 rdl*3 legpress*3 legcurl*3 adduct*2 calfstand*4 crunch*3')},
  {k:'quick',name:'Quick 30',d:'Six moves for a busy day',items:it('goblet*3 dbbench*3 dbrow*3 dbrdl*2 dbohp*2 plank*2')},
];

// met: easy / steady / hard. Activity energy values are rounded estimates, so the app labels them "about".
export const SPORTS = {
  football:{n:'Football',met:[5,7,9.5],vs:1,mins:90,g:['SOCCER','FUTSAL']},
  padel:{n:'Padel',met:[4.5,6,8],vs:1,mins:90,g:['PADEL','PLATFORM_TENNIS']},
  running:{n:'Running',met:[7,9.5,12],mins:30,g:['RUNNING','TREADMILL','TRACK_RUN','TRAIL_RUN','INCLINE_RUN','ULTRA_RUNNING']},
  walking:{n:'Walking',met:[2.8,3.5,4.8],mins:40,g:['WALKING','POWER_WALKING','NORDIC_WALKING','TREADMILL_WALK','INCLINE_WALK','HIKING']},
  cycling:{n:'Cycling',met:[5,7,10],mins:45,g:['BIKING','OUTDOOR_BIKE','STATIONARY_BIKE','SPINNING','MOUNTAIN_BIKE','GRAVEL_BIKING']},
  swimming:{n:'Swimming',met:[5,7,9.5],mins:40,g:['SWIMMING','SWIMMING_POOL','SWIMMING_OPEN_WATER']},
  basketball:{n:'Basketball',met:[5,6.5,8],vs:1,mins:60,g:['BASKETBALL']},
  tennis:{n:'Tennis',met:[5,7,8],vs:1,mins:60,g:['TENNIS','SQUASH','BADMINTON','TABLE_TENNIS','PICKLEBALL']},
  volleyball:{n:'Volleyball',met:[3,4,7],vs:1,mins:60,g:['VOLLEYBALL','VOLLEYBALL_BEACH']},
  boxing:{n:'Boxing',met:[5.5,7.8,10],mins:45,g:['BOXING','KICKBOXING','RUMBLE_BOXING','TITLE_BOXING_CLUB','MUAY_THAI']},
  yoga:{n:'Yoga and mobility',met:[2,2.5,4],mins:30,g:['YOGA','YOGA_VINYASA','YOGA_HATHA','YOGA_POWER','PILATES','STRETCHING','MOBILITY_TRAINING']},
  other:{n:'Other activity',met:[3,5,7.5],mins:45,g:['WORKOUT','HIIT','ROWING','ROWING_MACHINE','ELLIPTICAL','CIRCUIT_TRAINING','INTERVAL_WORKOUT']},
};
export const LIFTING = ['STRENGTH_TRAINING','WEIGHTS','WEIGHTLIFTING','WEIGHT_MACHINES','FREE_WEIGHTS','FUNCTIONAL_STRENGTH_TRAINING','OLYMPIC_WEIGHTLIFTING','BODY_WEIGHT'];
export const EFFORT = ['Easy','Steady','Hard'];

export const THEMES = {
  slate:{n:'Dark slate',c:['#1C2632','#3D8BFF','#8FD3FF']}, light:{n:'Light slate',c:['#E3E9F0','#1666F0','#2B3A4C']},
  auto:{n:'Match phone',c:['#1C2632','#3D8BFF','#E3E9F0']}, ember:{n:'Ember',c:['#1B1614','#FF5A3C','#FFB59E']},
  court:{n:'Court',c:['#FFFFFF','#1F3DFF','#DDF247']}, forest:{n:'Forest',c:['#10231C','#A8E05F','#F3E9D2']},
  berry:{n:'Berry',c:['#FFE9EC','#D6225B','#4A1238']},
};
export const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
