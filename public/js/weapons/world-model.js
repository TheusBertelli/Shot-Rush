// Low-poly virtual silhouettes. Coordinates are cosmetic, local to the held prop.
// One compact definition per weapon, shared by all remote characters.
const steel=0x64727a, dark=0x293137, polymer=0x42484a, wood=0x98613b, accent=0xd4b478;
const p=(x,y,z,w,h,d,c=dark,finish='matte',move='fixed',rx=0)=>({x,y,z,w,h,d,c,finish,move,rx});
const metal=(x,y,z,w,h,d,move='fixed',rx=0)=>p(x,y,z,w,h,d,steel,'metal',move,rx);
const tube=(x,y,z,w,h,d,c=steel,move='fixed')=>p(x,y,z,w,h,d,c,'round',move);
const grip=p(0,-.082,.018,.075,.14,.08,polymer,'matte','fixed',-.18);
const sight=z=>metal(0,.095,z,.033,.04,.033);
const rail=(z,d)=>metal(0,.075,z,.074,.018,d);
const muzzle=(z,y=.025)=>tube(0,y,z,.064,.064,.055);
const stock=(z,c=polymer)=>p(0,-.015,z,.10,.12,.19,c);
export const WORLD_WEAPONS=Object.freeze({
 pistol:{tip:[0,.025,-.2825],support:-.06,parts:[p(0,-.008,-.12,.088,.065,.29,polymer),metal(0,.042,-.12,.084,.062,.30,'slide'),grip,tube(0,.025,-.25,.040,.040,.065),sight(-.23),metal(0,-.15,.01,.067,.025,.071,'mag'),p(.044,.047,-.075,.006,.021,.08,dark,'matte','slide')]},
 smg:{tip:[0,.025,-.5475],support:-.29,parts:[p(0,0,-.15,.11,.13,.36),rail(-.15,.30),stock(.16),grip,p(0,-.115,-.17,.075,.21,.085,polymer,'matte','mag',-.12),tube(0,.025,-.44,.05,.05,.16),muzzle(-.52),sight(-.30),p(0,-.01,-.30,.12,.09,.16,polymer),metal(-.06,.045,-.22,.028,.022,.055,'slide'),metal(0,.034,.20,.058,.018,.15)]},
 rifle:{tip:[0,.04,-.7075],support:-.36,parts:[metal(0,.015,-.12,.10,.13,.32),p(0,.075,-.12,.10,.035,.30),stock(.19,wood),grip,p(0,.0,-.38,.11,.10,.22,wood),tube(0,.04,-.58,.042,.042,.22),muzzle(-.68,.04),sight(-.62),metal(0,-.10,-.16,.073,.15,.10,'mag',.10),metal(0,-.20,-.20,.073,.10,.095,'mag',.48),metal(.059,.045,-.11,.028,.025,.065,'slide'),tube(0,.073,-.565,.028,.028,.17,dark)]},
 sniper:{tip:[0,.035,-.8675],support:-.37,parts:[p(0,-.025,-.14,.11,.13,.48,polymer),stock(.20),grip,tube(0,.035,-.56,.052,.052,.38),muzzle(-.84,.035),tube(0,.135,-.21,.075,.075,.27,dark),tube(0,.135,-.37,.104,.104,.07),tube(0,.135,-.065,.092,.092,.07),rail(-.16,.24),metal(0,-.095,-.16,.065,.12,.11,'mag'),metal(.065,.04,-.08,.06,.03,.05,'slide'),tube(0,.135,-.29,.092,.092,.018),tube(0,.135,-.10,.092,.092,.018)]},
 lmg:{tip:[0,.02,-.8475],support:-.40,parts:[metal(0,.005,-.17,.14,.15,.40),rail(-.12,.33),stock(.21),grip,p(0,-.14,-.20,.20,.19,.21,polymer,'matte','mag'),metal(0,-.055,-.20,.21,.026,.22,'mag'),p(0,.02,-.44,.10,.10,.22),tube(0,.02,-.68,.056,.056,.25),muzzle(-.82,.02),sight(-.38),metal(.071,.045,-.16,.039,.022,.055,'slide'),metal(0,-.071,-.46,.12,.025,.17)]},
 shotgun:{tip:[0,.033,-.8175],support:-.43,parts:[metal(0,.005,-.14,.10,.13,.33),stock(.21),grip,tube(0,.033,-.53,.057,.057,.52),tube(0,-.028,-.47,.049,.049,.38),p(0,-.028,-.43,.12,.095,.23,polymer,'matte','pump'),muzzle(-.79,.033),sight(-.70),p(0,-.08,-.16,.035,.035,.075,accent,'metal','shell'),p(0,-.067,-.16,.063,.004,.092,dark)]},
 launcher:{tip:[0,.045,-.6475],support:-.39,parts:[tube(0,.045,-.27,.138,.138,.64,polymer),tube(0,.045,-.61,.164,.164,.075),tube(0,.045,-.43,.150,.150,.045),tube(0,.045,-.16,.150,.150,.045),tube(0,.045,.06,.158,.158,.065),grip,p(0,-.09,-.39,.07,.13,.075),p(.041,.116,-.21,.064,.045,.10),p(.041,.149,-.22,.027,.022,.025,accent),tube(0,.045,.10,.104,.104,.13,steel,'mag')]},
 laser:{tip:[0,.045,-.7075],support:-.36,parts:[p(0,.015,-.12,.102,.115,.32),metal(0,-.01,-.38,.10,.08,.24),stock(.18),grip,tube(0,.045,-.58,.054,.054,.18),muzzle(-.68,.045),rail(-.13,.26),p(0,-.115,-.15,.075,.145,.095,polymer,'matte','mag'),p(.039,-.115,-.15,.008,.09,.06,0x62eeff,'energy','mag'),p(.054,.035,-.29,.008,.018,.30,0x62eeff,'energy'),p(-.054,.035,-.29,.008,.018,.30,0x62eeff,'energy'),metal(.059,.05,-.12,.035,.028,.05,'slide')]},
 knife:{tip:[0,0,-.40],support:.05,parts:[p(0,0,-.025,.06,.052,.16,polymer),metal(0,0,-.112,.10,.045,.035),metal(0,0,-.25,.074,.025,.25),metal(0,0,-.385,.045,.015,.05),metal(0,0,.077,.055,.044,.014)]}
});
