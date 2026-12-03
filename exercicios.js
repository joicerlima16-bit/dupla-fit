/* Dupla Fit · biblioteca de exercícios
   - Músculos: free-exercise-db (domínio público, Unlicense) — github.com/yuhonas/free-exercise-db
   - Cuidados por lesão: só o que está escrito em estudos revisados por pares (FONTES).
     "direto" = o estudo fala deste exercício; "semelhança" = o estudo fala de um movimento
     igual (mesma articulação, mesma posição) e o app aplica a mesma regra, dizendo isso.
   - Fotos: Wikimedia Commons, licenças livres, com crédito ao autor.
   - Animação: desenho em linha gerado aqui mesmo (SVG), músculos acesos em neon. */
(function(){
"use strict";

const FONTES={
  kolber:{curta:"Kolber et al., 2010",
    ref:"Kolber MJ, Beekhuizen KS, Cheng MS, Hellman MA. Shoulder injuries attributed to resistance training: a brief review. J Strength Cond Res. 2010;24(6):1696-1704.",
    url:"https://nsuworks.nova.edu/hpd_pt_facarticles/92",
    resumo:"Revisão sobre lesões de ombro na musculação. Aponta como posições de risco a descida funda do supino, o crucifixo, o mergulho (paralelas/banco) e a posição \"high-five\" (braço aberto e girado para trás com carga), como no desenvolvimento e na puxada atrás da nuca. Recomenda limitar a descida do supino e puxar ou empurrar sempre pela frente."},
  powers:{curta:"Powers et al., 2014",
    ref:"Powers CM, Ho KY, Chen YJ, Souza RB, Farrokhi S. Patellofemoral joint stress during weight-bearing and non-weight-bearing quadriceps exercises. J Orthop Sports Phys Ther. 2014;44(5):320-327.",
    url:"https://doi.org/10.2519/jospt.2014.4936",
    resumo:"Mediu a pressão na articulação da patela. No agachamento ela é maior com o joelho muito dobrado (60° a 90°); na cadeira extensora, com o joelho quase esticado (0° a 30°). Recomenda agachar de 45° a 0° e fazer a extensora de 90° a 45°."},
  mcgill:{curta:"McGill, 1998",
    ref:"McGill SM. Low back exercises: evidence for improving exercise regimens. Phys Ther. 1998;78(7):754-765.",
    url:"https://pubmed.ncbi.nlm.nih.gov/9672547/",
    resumo:"Mediu a carga na coluna lombar em exercícios comuns. Abdominal tradicional passa de 3.000 N de compressão e a elevação de pernas é ainda maior. Recomenda o abdominal curto (curl-up) e a prancha lateral, que trabalham o tronco com pouca carga na coluna, e levantar peso com a coluna neutra, dobrando no quadril e com a carga perto do corpo."},
  polovinets:{curta:"Polovinets et al., 2018",
    ref:"Polovinets O, Wolf A, Wollstein R. Force transmission through the wrist during performance of push-ups on a hyperextended and a neutral wrist. J Hand Ther. 2018;31(3):322-330.",
    url:"https://doi.org/10.1016/j.jht.2017.04.005",
    resumo:"Comparou flexões com o punho dobrado para trás e com o punho reto (segurando um apoio). Com o punho reto a força passa de forma mais uniforme, e os autores concluem que é provavelmente mais seguro."},
  freedb:{curta:"free-exercise-db",
    ref:"Free Exercise DB (domínio público, Unlicense), base aberta com mais de 800 exercícios e os músculos trabalhados.",
    url:"https://github.com/yuhonas/free-exercise-db"}
};

/* nomes dos músculos (como vêm na base) em português */
const MNOME={chest:"Peitoral",shoulders:"Ombros (deltoides)",triceps:"Tríceps",biceps:"Bíceps",forearms:"Antebraço",
  lats:"Dorsal (latíssimo)","middle back":"Meio das costas","lower back":"Lombar",traps:"Trapézio",abdominals:"Abdômen",
  glutes:"Glúteos",quadriceps:"Quadríceps",hamstrings:"Posteriores da coxa",calves:"Panturrilha",abductors:"Abdutores (lateral do quadril)"};

/* fotos (Wikimedia Commons). f = nome do arquivo, a = autor, l = licença */
const C=(f,a,l)=>({f,a,l});
const MAQ_CABO=C("Functional Trainer Exercise Machine at Gym.jpg","KeepActive Australia","CC BY-SA 4.0");
const VOADOR=C("Pec deck Fly.jpg","Aliva Sahoo","CC BY-SA 4.0");

/* ----- biblioteca -----
   n nome · e eficiência (3 = mais eficiente) · db id na free-exercise-db · mu [principais, secundários]
   foto · an animação · ap nome do aparelho */
const LIB={
  Peito:[
    {n:"Supino reto com barra",e:3,db:"Barbell_Bench_Press_-_Medium_Grip",mu:[["chest"],["shoulders","triceps"]],ap:"Banco reto e barra",foto:C("Weight Bench set.jpg","SAgbley","CC BY-SA 4.0"),an:"supino"},
    {n:"Supino na máquina, pegada neutra",e:3,db:"Leverage_Chest_Press",mu:[["chest"],["shoulders","triceps"]],ap:"Supino articulado (máquina)",foto:C("Girl doing chest press machine exercise.jpg","Tyler Read","CC BY 2.0"),an:"supinoMaq"},
    {n:"Supino com halteres",e:3,db:"Dumbbell_Bench_Press",mu:[["chest"],["shoulders","triceps"]],ap:"Banco reto e halteres",foto:C("Dumbbell-bench-press-2.png","Everkinetic","CC BY-SA 3.0"),an:"supinoHalter"},
    {n:"Crucifixo na máquina (voador)",e:2,db:"Butterfly",mu:[["chest"],[]],ap:"Voador (peck deck)",foto:VOADOR,an:"voador"},
    {n:"Crossover no cabo",e:2,db:"Cable_Crossover",mu:[["chest"],["shoulders"]],ap:"Crossover (estação de cabos)",foto:C("Chest flies with cable machine - cable crossover flies.jpg","Nenad Stojkovic","CC BY 2.0"),an:"crossover"},
    {n:"Flexão de braço",e:2,db:"Pushups",mu:[["chest"],["shoulders","triceps"]],ap:"Peso do corpo (opcional: apoios para as mãos)",foto:C("Girl doing push-ups from the side.jpg","PTPioneer","CC BY 2.0"),an:"flexao"}],
  Costas:[
    {n:"Puxada frontal",e:3,db:"Wide-Grip_Lat_Pulldown",mu:[["lats"],["biceps","middle back","shoulders"]],ap:"Puxador alto (pulley)",foto:C("Lat pulldown machine 20180112.jpg","Santeri Viinamäki","CC BY-SA 4.0"),an:"puxada"},
    {n:"Remada baixa, pegada neutra",e:3,db:"Seated_Cable_Rows",mu:[["middle back"],["biceps","lats","shoulders"]],ap:"Remada baixa (pulley baixo)",foto:C("Woman using a seated cable row machine at the gym.jpg","Miguel Angel Omaña Rojas","CC0"),an:"remadaBaixa"},
    {n:"Remada curvada com barra",e:3,db:"Bent_Over_Barbell_Row",mu:[["middle back"],["biceps","lats","shoulders"]],ap:"Barra livre",foto:C("Barbell row.jpg","embhoo","CC BY 2.0"),an:"remadaCurvada"},
    {n:"Remada na máquina com apoio no peito",e:2,db:"Leverage_Iso_Row",mu:[["lats"],["biceps","middle back"]],ap:"Remada articulada (máquina)",foto:C("Woman using a seated cable row machine at the gym.jpg","Miguel Angel Omaña Rojas","CC0"),an:"remadaMaq"},
    {n:"Pulldown com braço estendido",e:2,db:"Straight-Arm_Pulldown",mu:[["lats"],[]],ap:"Estação de cabos",foto:MAQ_CABO,an:"pulldownReto"}],
  Ombros:[
    {n:"Desenvolvimento com halteres",e:3,db:"Dumbbell_Shoulder_Press",mu:[["shoulders"],["triceps"]],ap:"Banco com encosto e halteres",foto:C("Girl doing dumbbell shoulder press.jpg","Trainer Academy","CC BY-SA 3.0"),an:"desenvolvimento"},
    {n:"Desenvolvimento na máquina",e:3,db:"Leverage_Shoulder_Press",mu:[["shoulders"],["triceps"]],ap:"Desenvolvimento articulado (máquina)",foto:C("Shoulder Press.jpg","Aliva Sahoo","CC BY-SA 4.0"),an:"desenvolvimentoMaq"},
    {n:"Elevação lateral no cabo",e:2,db:"Standing_Low-Pulley_Deltoid_Raise",mu:[["shoulders"],["forearms"]],ap:"Estação de cabos (polia baixa)",foto:MAQ_CABO,an:"elevacaoCabo"},
    {n:"Elevação lateral com halteres",e:2,db:"Side_Lateral_Raise",mu:[["shoulders"],[]],ap:"Halteres",foto:C("DumbbellLateralRaise.JPG","George Stepanek","CC BY-SA 3.0"),an:"elevacao"},
    {n:"Crucifixo inverso na máquina",e:2,db:"Reverse_Machine_Flyes",mu:[["shoulders"],[]],ap:"Voador (sentado de frente para o encosto)",foto:VOADOR,an:"voadorInverso"}],
  "Bíceps":[
    {n:"Rosca direta com barra",e:3,db:"Barbell_Curl",mu:[["biceps"],["forearms"]],ap:"Barra (reta ou W)",foto:C("Young attractive man athlete doing exercise with the barbell in the gym.jpg","Nenad Stojkovic","CC BY 2.0"),an:"rosca"},
    {n:"Rosca na máquina (Scott)",e:3,db:"Machine_Preacher_Curls",mu:[["biceps"],[]],ap:"Banco Scott",foto:C("PreacherBenchBicepsCurl.JPG","George Stepanek","CC BY-SA 3.0"),an:"scott"},
    {n:"Rosca alternada com halteres",e:2,db:"Dumbbell_Alternate_Bicep_Curl",mu:[["biceps"],["forearms"]],ap:"Halteres",foto:C("Dumbbell bicep curls.jpg","PTPioneer","CC BY 2.0"),an:"roscaHalter"},
    {n:"Rosca martelo, pegada neutra",e:2,db:"Hammer_Curls",mu:[["biceps"],[]],ap:"Halteres",foto:C("Dumbbells on rack 20180112.jpg","Santeri Viinamäki","CC BY-SA 4.0"),an:"roscaHalter"}],
  "Tríceps":[
    {n:"Tríceps na corda",e:3,db:"Triceps_Pushdown_-_Rope_Attachment",mu:[["triceps"],[]],ap:"Polia alta com corda",foto:C("CableMachinePushdown.JPG","George Stepanek","CC BY-SA 3.0"),an:"tricepsCorda"},
    {n:"Tríceps testa com barra",e:3,db:"EZ-Bar_Skullcrusher",mu:[["triceps"],["forearms"]],ap:"Banco reto e barra W",foto:C("DumbbellTricepsExtension.JPG","George Stepanek","CC BY-SA 3.0"),an:"tricepsTesta"},
    {n:"Tríceps na máquina",e:2,db:"Machine_Triceps_Extension",mu:[["triceps"],[]],ap:"Tríceps articulado (máquina)",foto:C("DumbbellTricepsExtension.JPG","George Stepanek","CC BY-SA 3.0"),an:"tricepsMaq"},
    {n:"Mergulho no banco",e:2,db:"Bench_Dips",mu:[["triceps"],["chest","shoulders"]],ap:"Banco reto",foto:C("US Navy 090212-N-2475A-005 Machinist's Mate 2nd Class John Brechwald, from San Jose, Calif., performs bench dips with two 45 lb weights.jpg","Marinha dos EUA","Domínio público"),an:"mergulho"},
    {n:"Tríceps coice no cabo",e:2,db:"Cable_One_Arm_Tricep_Extension",mu:[["triceps"],[]],ap:"Estação de cabos (polia baixa)",foto:MAQ_CABO,an:"tricepsCoice"}],
  Pernas:[
    {n:"Agachamento livre com barra",e:3,db:"Barbell_Squat",mu:[["quadriceps"],["calves","glutes","hamstrings","lower back"]],ap:"Rack (gaiola) e barra",foto:C("Woman doing squat workout in gym with barbell, back view.jpg","Nenad Stojkovic","CC BY 2.0"),an:"agachamento"},
    {n:"Leg press",e:3,db:"Leg_Press",mu:[["quadriceps"],["calves","glutes","hamstrings"]],ap:"Leg press 45°",foto:C("Leg Press Machine.jpg","Paulmcdonald","CC BY-SA 4.0"),an:"legpress"},
    {n:"Hack na máquina",e:3,db:"Hack_Squat",mu:[["quadriceps"],["calves","glutes","hamstrings"]],ap:"Hack squat",foto:C("HackSquatMachineExercise.JPG","George Stepanek","CC BY-SA 3.0"),an:"hack"},
    {n:"Cadeira extensora",e:2,db:"Leg_Extensions",mu:[["quadriceps"],[]],ap:"Cadeira extensora",foto:C("Stephen Leg Extension.jpg","Sdicristina","CC0"),an:"extensora"},
    {n:"Mesa flexora",e:2,db:"Lying_Leg_Curls",mu:[["hamstrings"],[]],ap:"Mesa flexora",foto:C("LyingLegCurlMachineExercise.JPG","George Stepanek","CC BY-SA 3.0"),an:"flexora"},
    {n:"Stiff com halteres",e:3,db:"Stiff-Legged_Dumbbell_Deadlift",mu:[["hamstrings"],["glutes","lower back"]],ap:"Halteres",foto:C("DumbbellDeadlift.JPG","George Stepanek","CC BY-SA 3.0"),an:"stiff"},
    {n:"Panturrilha na máquina",e:1,db:"Standing_Calf_Raises",mu:[["calves"],[]],ap:"Panturrilha (máquina)",foto:C("SeatedCalfRaiseMachineExercise.JPG","George Stepanek","CC BY-SA 3.0"),an:"panturrilha"}],
  "Glúteos":[
    {n:"Elevação pélvica",e:3,db:"Barbell_Hip_Thrust",mu:[["glutes"],["calves","hamstrings"]],ap:"Banco e barra com protetor",foto:C("Barbell pad.jpg","RickyBennison","CC0"),an:"pelvica"},
    {n:"Cadeira abdutora",e:2,db:"Thigh_Abductor",mu:[["abductors"],["glutes"]],ap:"Cadeira abdutora",foto:C("Hip abductor machine.jpg","Teemeah","CC BY-SA 4.0"),an:"abdutora"},
    {n:"Glúteo no cabo (coice)",e:2,db:"One-Legged_Cable_Kickback",mu:[["glutes"],["hamstrings"]],ap:"Estação de cabos com tornozeleira",foto:MAQ_CABO,an:"coice"},
    {n:"Afundo com halteres",e:3,db:"Dumbbell_Lunges",mu:[["quadriceps"],["calves","glutes","hamstrings"]],ap:"Halteres",foto:C("Dumbbell lunges.jpg","Tyler Read","CC BY 2.0"),an:"afundo"}],
  "Abdômen":[
    {n:"Prancha no antebraço",e:3,db:"Plank",mu:[["abdominals"],[]],ap:"Colchonete",foto:C("A U.S. Coast Guard recruit, assigned to Company Oscar 188, performs a plank during incentive training at Coast Guard Training Center Cape May in Cape May, N.J., July 31, 2013 130731-G-WA946-943.jpg","Guarda Costeira dos EUA","Domínio público"),an:"prancha"},
    {n:"Prancha lateral",e:3,db:"Side_Bridge",mu:[["abdominals"],["shoulders"]],ap:"Colchonete",foto:C("Side Plank.jpg","Jaykayfit","CC BY-SA 3.0"),an:"pranchaLateral"},
    {n:"Abdominal curto (curl-up)",e:3,db:"Crunches",mu:[["abdominals"],[]],ap:"Colchonete",foto:C("Yoga mat and water bottle in a living room.jpg","Femivaco","CC BY 4.0"),an:"curlup"},
    {n:"Prancha com as mãos",e:2,db:"Plank",mu:[["abdominals"],[]],ap:"Colchonete",foto:C("Plank.jpg","Jaykayfit","CC BY-SA 3.0"),an:"pranchaMaos"},
    {n:"Abdominal na máquina",e:2,db:"Ab_Crunch_Machine",mu:[["abdominals"],[]],ap:"Abdominal (máquina)",foto:C("JTF Pumping Iron DVIDS204608.jpg","Sgt. Carmen Steinbach (Exército dos EUA)","Domínio público"),an:"abdMaq"},
    {n:"Elevação de pernas deitada",e:2,db:"Flat_Bench_Lying_Leg_Raise",mu:[["abdominals"],[]],ap:"Banco ou colchonete",foto:C("Straight Leg Raise Exercise.jpeg","Fruityfruit","CC BY-SA 3.0"),an:"elevPernas"},
    {n:"Abdominal bicicleta",e:2,db:"Air_Bike",mu:[["abdominals"],[]],ap:"Colchonete",foto:C("Bicycle crunch with back support.jpg","Tim Cigelske","CC BY-SA 2.0"),an:"abdBicicleta"}],
  Cardio:[
    {n:"Esteira inclinada",e:3,db:"Walking_Treadmill",mu:[["quadriceps"],["calves","glutes","hamstrings"]],ap:"Esteira",foto:C("Fit young man caucasian running on machine treadmill workout in gym.jpg","Nenad Stojkovic","CC BY 2.0"),an:"esteira"},
    {n:"Escada",e:3,db:"Step_Mill",mu:[["quadriceps"],["calves","glutes","hamstrings"]],ap:"Simulador de escada",foto:C("Stair machine.jpg","Teemeah","CC BY-SA 4.0"),an:"escada"},
    {n:"Bicicleta",e:2,db:"Bicycling_Stationary",mu:[["quadriceps"],["calves","glutes","hamstrings"]],ap:"Bicicleta ergométrica",foto:C("Fahrrad-Ergometer 01 KMJ.jpg","KMJ","CC BY-SA 3.0"),an:"bike"}]
};

/* ----- cuidados por lesão -----
   w punho/mão · o ombro · j joelho · l lombar
   nv: "evitar" (sai do treino), "adaptar" (fica, com o ajuste), "indicado" (a fonte recomenda)
   como: "direto" ou "semelhança" */
const R=(nv,f,como,txt)=>({nv,f,como,txt});
const REGRAS={
  "Supino reto com barra":{o:R("adaptar","kolber","direto","Desça a barra só até um rolo de toalha ou protetor no peito, sem os cotovelos passarem da linha do tronco.")},
  "Supino com halteres":{o:R("adaptar","kolber","semelhança","Mesmo cuidado do supino: pare a descida antes de os cotovelos passarem da linha do tronco.")},
  "Supino na máquina, pegada neutra":{o:R("adaptar","kolber","semelhança","Mesmo cuidado do supino: ajuste o banco para as mãos não voltarem além da linha do peito.")},
  "Flexão de braço":{o:R("adaptar","kolber","semelhança","Mesmo cuidado do supino: não deixe o peito descer além da linha dos cotovelos."),
                     w:R("adaptar","polovinets","direto","Apoie as mãos em halteres ou suportes de flexão para manter o punho reto.")},
  "Crucifixo na máquina (voador)":{o:R("evitar","kolber","direto","O crucifixo aparece entre os exercícios ligados a instabilidade do ombro e ruptura do peitoral.")},
  "Crossover no cabo":{o:R("evitar","kolber","semelhança","É um crucifixo no cabo, com o braço aberto e para trás sob carga.")},
  "Mergulho no banco":{o:R("evitar","kolber","direto","O mergulho aparece entre os exercícios ligados a lesões do ombro e do peitoral.")},
  "Desenvolvimento com halteres":{o:R("adaptar","kolber","direto","Empurre à frente da cabeça, nunca atrás da nuca, e não abra os cotovelos para trás embaixo (posição \"high-five\").")},
  "Desenvolvimento na máquina":{o:R("adaptar","kolber","semelhança","Ajuste o banco para começar com os cotovelos à frente do corpo, sem a posição \"high-five\".")},
  "Puxada frontal":{o:R("adaptar","kolber","direto","Puxe sempre pela frente, até o queixo. A puxada atrás da nuca é a que o estudo aponta como risco.")},
  "Agachamento livre com barra":{j:R("adaptar","powers","direto","Desça só até cerca de 45° de joelho (meio agachamento), onde a pressão na patela é menor."),
                                 l:R("adaptar","mcgill","semelhança","Mantenha a curva natural da lombar, sem arredondar as costas embaixo.")},
  "Leg press":{j:R("adaptar","powers","semelhança","Limite a descida a cerca de 45° de joelho, como no agachamento.")},
  "Hack na máquina":{j:R("adaptar","powers","semelhança","Limite a descida a cerca de 45° de joelho, como no agachamento.")},
  "Afundo com halteres":{j:R("adaptar","powers","semelhança","Passo curto e descida curta, sem dobrar muito o joelho da frente.")},
  "Cadeira extensora":{j:R("adaptar","powers","direto","Faça só de 90° a 45°: comece com o joelho dobrado e pare antes de esticar a perna toda.")},
  "Remada curvada com barra":{l:R("adaptar","mcgill","semelhança","Dobre no quadril com a coluna neutra e a barra perto do corpo. Se doer, prefira a remada com apoio no peito.")},
  "Stiff com halteres":{l:R("adaptar","mcgill","semelhança","Dobre no quadril com a coluna neutra e os halteres rente às pernas. Pare quando a lombar começar a arredondar.")},
  "Elevação de pernas deitada":{l:R("evitar","mcgill","direto","A elevação de pernas teve compressão na lombar ainda maior que a do abdominal tradicional.")},
  "Abdominal na máquina":{l:R("evitar","mcgill","semelhança","É um abdominal tradicional com carga, que passou de 3.000 N de compressão na lombar.")},
  "Abdominal bicicleta":{l:R("evitar","mcgill","semelhança","Junta flexão do tronco com elevação das pernas, os dois movimentos de maior carga na lombar no estudo.")},
  "Abdominal curto (curl-up)":{l:R("indicado","mcgill","direto","Recomendado pelo estudo: trabalha o abdômen com pouca carga na lombar.")},
  "Prancha lateral":{l:R("indicado","mcgill","direto","Recomendada pelo estudo: trabalha o tronco com pouca carga na lombar. Comece apoiando os joelhos.")},
  "Prancha com as mãos":{w:R("adaptar","polovinets","semelhança","Mesma posição de punho da flexão: prefira a prancha no antebraço ou segure halteres.")}
};
const LESAO={"Punho / mão":"w","Ombro":"o","Joelho":"j","Coluna / lombar":"l"};
const LNOME={w:"punho",o:"ombro",j:"joelho",l:"lombar"};

/* =====================================================================
   Animação em linha (SVG). Pessoa de lado, olhando para a direita.
   Ângulos em graus: 0 = para cima, 90 = para frente (direita), 180 = para baixo, -90 = para trás.
   ===================================================================== */
const L={tr:44,ua:23,fa:21,th:31,sh:30,ft:9,nk:5,hd:7.5};
const W={tr:20,ua:9,fa:7.5,th:12.5,sh:9.5};
const rad=a=>a*Math.PI/180, dir=a=>[Math.sin(rad(a)),-Math.cos(rad(a))];
const add=(p,a,l)=>{const d=dir(a);return [p[0]+d[0]*l,p[1]+d[1]*l]};
const ang=(p,q)=>Math.atan2(q[0]-p[0],-(q[1]-p[1]))*180/Math.PI;
const lerp=(a,b,t)=>a+(b-a)*t;
const lerpA=(a,b,t)=>{let d=((b-a+540)%360)-180;return a+d*t};

/* dois ossos: da raiz até o alvo; pref = direção para onde a articulação do meio aponta */
function ik(R,T,l1,l2,pref){
  let dx=T[0]-R[0],dy=T[1]-R[1],d=Math.hypot(dx,dy);
  d=Math.max(Math.abs(l1-l2)+.01,Math.min(l1+l2-.01,d));
  const base=Math.atan2(dy,dx), a=Math.acos((l1*l1+d*d-l2*l2)/(2*l1*d));
  const c=s=>[R[0]+Math.cos(base+s*a)*l1,R[1]+Math.sin(base+s*a)*l1];
  const m1=c(1),m2=c(-1), sc=m=>(m[0]-R[0])*pref[0]+(m[1]-R[1])*pref[1];
  const M=sc(m1)>=sc(m2)?m1:m2;
  return [ang(R,M),ang(M,T)];
}

/* resolve uma pose em pontos. Campos: hip, t (tronco), hand/ua+fa, foot/th+sh, ev/kv (preferência
   do cotovelo/joelho), hand2/foot2 (segundo braço/perna, mais apagados), hd (inclinação da cabeça) */
function solve(p){
  const hip=p.hip, sho=add(hip,p.t,L.tr), nk=add(sho,p.t+(p.hd||0),L.nk), head=add(nk,p.t+(p.hd||0),L.hd);
  const arm=(hand,ua,fa,ev)=>{ if(hand){[ua,fa]=ik(sho,hand,L.ua,L.fa,ev||[0,1])} const el=add(sho,ua,L.ua); return {el,ha:add(el,fa,L.fa),ua,fa} };
  const leg=(foot,th,sh,kv)=>{ if(foot){[th,sh]=ik(hip,foot,L.th,L.sh,kv||[1,0])} const kn=add(hip,th,L.th),an=add(kn,sh,L.sh); return {kn,an,toe:add(an,sh-90,L.ft),th,sh} };
  const o={hip,sho,nk,head,t:p.t,
    A:arm(p.hand,p.ua,p.fa,p.ev), G:leg(p.foot,p.th,p.sh,p.kv)};
  if(p.hand2||p.ua2!=null) o.A2=arm(p.hand2,p.ua2,p.fa2,p.ev);
  if(p.foot2||p.th2!=null) o.G2=leg(p.foot2,p.th2,p.sh2,p.kv2||p.kv);
  return o;
}
function mixPose(a,b,t){
  const o={};
  for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
    const x=a[k],y=b[k]??x, xx=x??y;
    if(Array.isArray(xx)&&typeof xx[0]==="number") o[k]=[lerp(xx[0],y[0],t),lerp(xx[1],y[1],t)];
    else if(typeof xx==="number") o[k]=(k==="t"||k==="hd"||/^(ua|fa|th|sh)2?$/.test(k))?lerpA(xx,y,t):lerp(xx,y,t);
    else o[k]=xx;
  }
  return o;
}

/* ----- músculos: em que osso, de que lado, qual trecho ----- */
const MREG={
  chest:[["tr",1,.62,.9]], abdominals:[["tr",1,.1,.55]], "lower back":[["tr",-1,.06,.38]],
  lats:[["tr",-1,.42,.82]], "middle back":[["tr",-1,.5,.86]], traps:[["tr",-1,.86,1]],
  shoulders:[["ua",0,0,.32]], biceps:[["ua",1,.32,.9]], triceps:[["ua",-1,.25,.9]], forearms:[["fa",1,.08,.7]],
  glutes:[["th",-1,-.1,.28]], quadriceps:[["th",1,.12,.9]], hamstrings:[["th",-1,.3,.92]],
  calves:[["sh",-1,.1,.55]], abductors:[["th",0,0,.42]]
};
/* lado "frente" de cada osso: tronco = normal à esquerda do vetor; membros = o oposto */
function seg(o,s,side){
  const G=s==="th"||s==="sh"?o.G:o.A;
  const P={tr:[o.hip,o.sho],ua:[o.sho,G.el],fa:[G.el,G.ha],th:[o.hip,G.kn],sh:[G.kn,G.an]}[s];
  return P;
}
function mPath(o,s,side,a,b){
  const [p,q]=seg(o,s), dx=q[0]-p[0], dy=q[1]-p[1], len=Math.hypot(dx,dy)||1;
  let nx=-dy/len, ny=dx/len; if(s!=="tr"){nx=-nx;ny=-ny}
  const off=side*(W[s]/2-W[s]*.24);
  const P=t=>[p[0]+dx*t+nx*off, p[1]+dy*t+ny*off];
  const A=P(Math.max(0,a)),B=P(Math.min(1,b));
  return `M${A[0].toFixed(1)} ${A[1].toFixed(1)}L${B[0].toFixed(1)} ${B[1].toFixed(1)}`;
}

/* ----- aparelhos (desenho fixo) e pesos (seguem a mão/pé) ----- */
const PR={
  floor:"M10 150H190",
  bench:(y,x1,x2)=>`M${x1} ${y}H${x2}M${x1} ${y+5}H${x2}M${x1+10} ${y+5}V150M${x2-10} ${y+5}V150`,
  seatBack:(x,y,h,lean)=>`M${x} ${y}L${x-lean} ${y-h}`,
  column:(x)=>`M${x} 150V12H${x-30}M${x-6} 150V20`,
  stack:(x)=>`M${x-10} 150V112H${x+10}V150M${x-10} 120H${x+10}M${x-10} 128H${x+10}M${x-10} 136H${x+10}M${x-10} 144H${x+10}`
};
const KIT={
  bar:(p)=>`<circle cx="${p[0]}" cy="${p[1]}" r="11" class="pl"/><circle cx="${p[0]}" cy="${p[1]}" r="2.5" class="pl"/>`,
  db:(p)=>`<rect x="${p[0]-6}" y="${p[1]-4}" width="12" height="8" rx="2" class="pl"/>`,
  grip:(p)=>`<circle cx="${p[0]}" cy="${p[1]}" r="3.2" class="pl"/>`,
  pad:(p)=>`<circle cx="${p[0]}" cy="${p[1]}" r="5" class="pl"/>`
};

/* =====================================================================
   Cada animação: poses (A, B, ...), aparelho (paths fixos), peso (bar/db/grip/pad em hand/foot),
   cabo (ponto fixo até a mão/pé), vista. "dur" em segundos.
   ===================================================================== */
const ST={hip:[100,86],t:0,ua:180,fa:180,th:180,sh:180};
const SIT={hip:[92,112],t:0,ua:180,fa:180,th:90,sh:180};
const AN={
  supino:{prop:[PR.bench(112,38,140)],kit:"bar",poses:[
    {hip:[118,104],t:-90,hd:-6,ua:8,fa:0,foot:[150,148]},
    {hip:[118,104],t:-90,hd:-6,ua:110,fa:8,foot:[150,148]}]},
  supinoHalter:{prop:[PR.bench(112,38,140)],kit:"db",poses:[
    {hip:[118,104],t:-90,hd:-6,ua:8,fa:0,foot:[150,148]},
    {hip:[118,104],t:-90,hd:-6,ua:115,fa:5,foot:[150,148]}]},
  supinoMaq:{prop:[PR.bench(116,60,112),PR.seatBack(62,114,64,10),PR.column(178)],kit:"grip",cable:null,poses:[
    {...SIT,hip:[78,108],t:-8,hand:[128,62],ev:[0,1],th:95,foot:[118,148]},
    {...SIT,hip:[78,108],t:-8,hand:[100,64],ev:[-1,.4],th:95,foot:[118,148]}]},
  voador:{view:"front",seat:true,prop:["M74 112H126"],kit:"grip",poses:[
    {...ST,hip:[100,110],ua:90,fa:0,uk:1},{...ST,hip:[100,110],ua:90,fa:-6,uk:.22}]},
  voadorInverso:{view:"back",seat:true,prop:["M74 112H126"],kit:"grip",poses:[
    {...ST,hip:[100,110],ua:92,fa:92,uk:.2,fk:.2},{...ST,hip:[100,110],ua:92,fa:92,uk:1,fk:1}]},
  crossover:{view:"front",kit:"grip",cables:[[170,18],[30,18]],poses:[
    {...ST,ua:105,fa:80},{...ST,ua:168,fa:200}]},
  flexao:{kit:null,poses:[
    {hip:[70,118],t:68,hand:[111,149],ev:[-1,-.3],foot:[14,147],kv:[0,1]},
    {hip:[74,126],t:80,hand:[111,149],ev:[-1,-.6],foot:[14,147],kv:[0,1]}]},
  puxada:{view:"back",seat:true,prop:["M74 112H126"],kit:"grip",bar:true,cablesTop:true,poses:[
    {...ST,hip:[100,110],ua:14,fa:4},
    {...ST,hip:[100,110],ua:118,fa:-40}]},
  remadaBaixa:{prop:[PR.bench(126,50,116),"M160 150V96"],kit:"grip",cable:[160,108],poses:[
    {hip:[74,120],t:14,hand:[136,94],ev:[0,1],foot:[150,128],kv:[0,-1]},
    {hip:[74,120],t:-6,hand:[94,96],ev:[-1,0],foot:[150,128],kv:[0,-1]}]},
  remadaCurvada:{kit:"bar",poses:[
    {hip:[90,88],t:62,hand:[128,134],ev:[-1,0],foot:[104,148],kv:[1,0]},
    {hip:[90,88],t:62,hand:[110,112],ev:[-1,-1],foot:[104,148],kv:[1,0]}]},
  remadaMaq:{prop:[PR.bench(118,62,108),"M126 70L132 104M126 70H140"],kit:"grip",poses:[
    {hip:[84,112],t:14,hand:[150,86],ev:[0,1],foot:[124,148]},
    {hip:[84,112],t:14,hand:[112,90],ev:[-1,0],foot:[124,148]}]},
  pulldownReto:{kit:"grip",cable:[168,16],poses:[
    {...ST,t:18,foot:[106,148],hand:[150,42],ev:[0,1]},
    {...ST,t:18,foot:[106,148],hand:[124,94],ev:[0,1]}]},
  desenvolvimento:{view:"front",seat:true,prop:["M74 112H126"],kit:"db",poses:[
    {...ST,hip:[100,110],ua:100,fa:2},{...ST,hip:[100,110],ua:18,fa:-2}]},
  desenvolvimentoMaq:{view:"front",seat:true,prop:["M74 112H126"],kit:"grip",poses:[
    {...ST,hip:[100,110],ua:100,fa:2},{...ST,hip:[100,110],ua:18,fa:-2}]},
  elevacao:{view:"front",kit:"db",poses:[{...ST,ua:172,fa:172},{...ST,ua:92,fa:96}]},
  elevacaoCabo:{view:"front",kit:"grip",cables:[[40,150],[160,150]],cross:true,poses:[{...ST,ua:172,fa:172},{...ST,ua:92,fa:96}]},
  rosca:{kit:"bar",poses:[{...ST,ua:182,fa:182},{...ST,ua:184,fa:30}]},
  roscaHalter:{kit:"db",poses:[{...ST,ua:182,fa:182},{...ST,ua:184,fa:30}]},
  scott:{prop:["M109 80L125 104M125 104V150",PR.bench(118,64,100)],kit:"bar",poses:[
    {hip:[84,114],t:22,ua:152,fa:150,th:90,foot:[118,148]},
    {hip:[84,114],t:22,ua:152,fa:20,th:90,foot:[118,148]}]},
  tricepsCorda:{kit:"grip",cable:[128,10],poses:[
    {...ST,t:10,ua:178,fa:30,foot:[104,148]},{...ST,t:10,ua:178,fa:176,foot:[104,148]}]},
  tricepsTesta:{prop:[PR.bench(112,38,140)],kit:"bar",poses:[
    {hip:[118,104],t:-90,hd:-6,ua:-20,fa:-4,foot:[150,148]},
    {hip:[118,104],t:-90,hd:-6,ua:-20,fa:-150,foot:[150,148]}]},
  tricepsMaq:{prop:[PR.bench(118,66,110),"M120 80V150"],kit:"grip",poses:[
    {hip:[86,112],t:0,ua:120,fa:20,th:90,foot:[118,148]},
    {hip:[86,112],t:0,ua:120,fa:150,th:90,foot:[118,148]}]},
  mergulho:{prop:[PR.bench(112,40,90)],kit:null,poses:[
    {hip:[90,98],t:-4,hand:[78,111],ev:[-1,0],foot:[156,148],kv:[0,-1]},
    {hip:[90,122],t:-4,hand:[78,111],ev:[-1,0],foot:[156,148],kv:[0,-1]}]},
  tricepsCoice:{kit:"grip",cable:[160,146],poses:[
    {hip:[92,90],t:55,ua:-120,fa:180,foot:[106,148],foot2:[70,148]},
    {hip:[92,90],t:55,ua:-120,fa:-120,foot:[106,148],foot2:[70,148]}]},
  agachamento:{kit:"bar",barOn:"sho",poses:[
    {...ST,hip:[100,84],t:0,hand:[96,40],ev:[0,1],foot:[104,148]},
    {...ST,hip:[82,112],t:30,hand:[95,82],ev:[0,1],foot:[104,148]}]},
  legpress:{prop:["M40 150L72 118L60 106M150 30L176 56M150 30L120 60"],kit:null,sled:true,poses:[
    {hip:[74,112],t:-40,ua:170,fa:120,foot:[142,58],kv:[0,-1]},
    {hip:[74,112],t:-40,ua:170,fa:120,foot:[120,80],kv:[0,-1]}]},
  hack:{prop:["M60 150L104 18M70 150H130"],kit:null,poses:[
    {hip:[90,86],t:-12,hand:[96,40],ev:[0,1],foot:[110,148]},
    {hip:[78,112],t:-14,hand:[86,64],ev:[0,1],foot:[110,148]}]},
  extensora:{prop:[PR.bench(116,58,106),PR.seatBack(60,114,60,4)],kit:"pad",padOn:"ankle",poses:[
    {hip:[74,108],t:-4,ua:176,fa:176,th:90,sh:180},
    {hip:[74,108],t:-4,ua:176,fa:176,th:90,sh:112}]},
  flexora:{prop:[PR.bench(120,40,150)],kit:"pad",padOn:"ankle",poses:[
    {hip:[92,112],t:90,hd:6,ua:180,fa:110,th:-90,sh:-90},
    {hip:[92,112],t:90,hd:6,ua:180,fa:110,th:-90,sh:-12}]},
  stiff:{kit:"db",poses:[
    {...ST,foot:[104,148],ua:182,fa:182},
    {...ST,hip:[90,88],t:72,foot:[104,148],ua:178,fa:178}]},
  panturrilha:{prop:["M90 150H126V144H90"],kit:null,poses:[
    {...ST,hip:[100,82],ua:180,fa:180,th:180,sh:180},
    {...ST,hip:[100,72],ua:180,fa:180,th:180,sh:180}]},
  pelvica:{prop:[PR.bench(102,14,60)],kit:"bar",barOn:"hip",poses:[
    {hip:[86,134],t:-35,ua:120,fa:150,foot:[124,148]},
    {hip:[104,98],t:-90,ua:150,fa:170,foot:[124,148]}]},
  abdutora:{view:"front",seat:true,prop:["M74 112H126"],kit:null,poses:[
    {...ST,hip:[100,110],ua:172,fa:180,thL:0},{...ST,hip:[100,110],ua:172,fa:180,thL:26}]},
  coice:{kit:null,cable:[176,146],ankleCable:true,poses:[
    {hip:[96,88],t:40,hand:[128,70],ev:[0,1],foot2:[104,148],th:178,sh:176},
    {hip:[96,88],t:40,hand:[128,70],ev:[0,1],foot2:[104,148],th:-130,sh:-170}]},
  afundo:{kit:"db",poses:[
    {...ST,hip:[96,86],foot:[124,148],foot2:[66,148],ua:180,fa:180},
    {...ST,hip:[94,110],foot:[124,148],foot2:[62,148],kv2:[0,1],ua:180,fa:180}]},
  prancha:{kit:null,hold:true,poses:[
    {hip:[84,128],t:84,hand:[134,150],ev:[0,1],foot:[22,148],kv:[0,1]},
    {hip:[84,127],t:84,hand:[134,150],ev:[0,1],foot:[22,148],kv:[0,1]}]},
  pranchaMaos:{kit:null,hold:true,poses:[
    {hip:[78,124],t:78,hand:[132,149],ev:[-1,0],foot:[22,148],kv:[0,1]},
    {hip:[78,123],t:78,hand:[132,149],ev:[-1,0],foot:[22,148],kv:[0,1]}]},
  pranchaLateral:{view:"front",lateral:76,kit:null,hold:true,poses:[
    {...ST,hip:[100,86],ua:180,fa:180,sobe:0},{...ST,hip:[100,86],ua:180,fa:180,sobe:-3}]},
  curlup:{kit:null,poses:[
    {hip:[100,140],t:-90,hd:0,ua:90,fa:-90,foot:[150,148],kv:[0,-1]},
    {hip:[100,140],t:-74,hd:-10,ua:90,fa:-90,foot:[150,148],kv:[0,-1]}]},
  abdMaq:{prop:[PR.bench(118,64,108),"M60 116L56 60"],kit:"grip",poses:[
    {hip:[82,112],t:-4,hand:[96,58],ev:[1,0],th:90,foot:[118,148]},
    {hip:[82,112],t:38,hand:[116,80],ev:[1,0],th:90,foot:[118,148]}]},
  elevPernas:{kit:null,poses:[
    {hip:[100,142],t:-90,hd:0,ua:90,fa:90,th:96,sh:90},
    {hip:[100,142],t:-90,hd:0,ua:90,fa:90,th:10,sh:10}]},
  abdBicicleta:{kit:null,poses:[
    {hip:[100,140],t:-72,hd:-10,ua:-30,fa:150,th:50,sh:130,th2:100,sh2:92},
    {hip:[100,140],t:-72,hd:-10,ua:-30,fa:150,th:100,sh:92,th2:50,sh2:130}]},
  esteira:{prop:["M24 150L176 136M24 142L176 128M164 128L150 50H140"],kit:null,walk:true,poses:[
    {...ST,hip:[98,78],foot:[122,135],foot2:[78,140],ua:160,fa:120,ua2:-160,fa2:150},
    {...ST,hip:[98,76],foot:[98,137],foot2:[98,138],ua:178,fa:150,ua2:178,fa2:150},
    {...ST,hip:[98,78],foot:[78,140],foot2:[122,135],ua:-160,fa:150,ua2:160,fa2:120},
    {...ST,hip:[98,76],foot:[98,138],foot2:[98,137],ua:178,fa:150,ua2:178,fa2:150}]},
  escada:{prop:["M40 150V120H80V96H120V72H160V150","M150 72L156 20H140"],kit:null,walk:true,poses:[
    {hip:[96,62],t:8,foot:[104,94],foot2:[86,118],ua:165,fa:110,ua2:-165,fa2:140},
    {hip:[100,52],t:8,foot:[110,94],foot2:[124,72],kv2:[1,0],ua:-165,fa:140,ua2:165,fa2:110}]},
  bike:{prop:["M70 150L92 116L120 150M92 116L86 104M78 104H96M120 150L132 70H140","M108 126m-11 0a11 11 0 1 0 22 0a11 11 0 1 0 -22 0"],kit:null,walk:true,poses:[
    {hip:[86,100],t:22,hand:[136,68],ev:[0,1],foot:[119,126],foot2:[97,126]},
    {hip:[86,100],t:22,hand:[136,68],ev:[0,1],foot:[108,137],foot2:[108,115]},
    {hip:[86,100],t:22,hand:[136,68],ev:[0,1],foot:[97,126],foot2:[119,126]},
    {hip:[86,100],t:22,hand:[136,68],ev:[0,1],foot:[108,115],foot2:[108,137]}]}
};

/* ---------- desenho ---------- */
const f1=n=>n.toFixed(1);
const ln=(a,b)=>`M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}`;
function capsules(segs,wcls){ /* contorno: traço grosso claro + traço fino escuro por cima */
  const outer=segs.map(([a,b,w])=>`<path d="${ln(a,b)}" stroke-width="${w+3}" class="bo"/>`).join("");
  const inner=segs.map(([a,b,w])=>`<path d="${ln(a,b)}" stroke-width="${w}" class="bi"/>`).join("");
  return outer+inner;
}
function drawSide(o,def,prim,sec){
  const A=o.A,G=o.G, back=[];
  if(o.G2) back.push([o.hip,o.G2.kn,W.th],[o.G2.kn,o.G2.an,W.sh],[o.G2.an,o.G2.toe,4]);
  if(o.A2) back.push([o.sho,o.A2.el,W.ua],[o.A2.el,o.A2.ha,W.fa]);
  const body=[[o.hip,o.sho,W.tr],[o.sho,o.nk,6],[o.hip,G.kn,W.th],[G.kn,G.an,W.sh],[G.an,G.toe,4],[o.sho,A.el,W.ua],[A.el,A.ha,W.fa]];
  let s=back.length?`<g opacity=".45">${capsules(back)}</g>`:"";
  // braço na frente do tronco: desenha tronco+pernas, depois braço
  s+=capsules(body.slice(0,5));
  s+=`<circle cx="${f1(o.head[0])}" cy="${f1(o.head[1])}" r="${L.hd+1.5}" class="bo"/><circle cx="${f1(o.head[0])}" cy="${f1(o.head[1])}" r="${L.hd}" class="bi"/>`;
  s+=muscles(o,prim,sec,["tr","th","sh"]);
  s+=capsules(body.slice(5));
  s+=muscles(o,prim,sec,["ua","fa"]);
  return s;
}
function muscles(o,prim,sec,only){
  let s="";
  const one=(m,cls)=>(MREG[m]||[]).filter(r=>only.includes(r[0])).forEach(([sg,side,a,b])=>{
    const w=side===0?W[sg]-4:Math.max(3,W[sg]*.42);
    s+=`<path d="${mPath(o,sg,side,a,b)}" stroke-width="${f1(w)}" class="${cls}"/>`});
  sec.forEach(m=>one(m,"ms")); prim.forEach(m=>one(m,"mp"));
  return s;
}

/* vista de frente/de costas: espelha braço e perna */
function drawFront(p,def,prim,sec){
  const cx=100, hip=p.hip, top=[hip[0],hip[1]-L.tr];
  const shR=[cx+13,top[1]+3], shL=[cx-13,top[1]+3], hR=[cx+7,hip[1]], hL=[cx-7,hip[1]];
  const mir=a=>-a;
  const uk=p.uk??1, fk=p.fk??1;
  const arm=(sh,ua,fa)=>{const d=dir(ua),e=dir(fa),el=[sh[0]+d[0]*L.ua*uk,sh[1]+d[1]*L.ua];return {el,ha:[el[0]+e[0]*L.fa*fk,el[1]+e[1]*L.fa]}};
  const thL=p.thL||0;
  const leg=(h,s)=>{ if(def.seat){const kn=[h[0]+s*(3+thL*.45),h[1]+9];return {kn,an:[kn[0],kn[1]+L.sh]}}
    const a=180-s*thL, kn=add(h,a,L.th);return {kn,an:add(kn,a,L.sh)} };
  const aR=arm(shR,p.ua,p.fa), aL=arm(shL,mir(p.ua),mir(p.fa));
  const lR=leg(hR,1), lL=leg(hL,-1);
  const head=[cx,top[1]-L.nk-L.hd];
  const segs=[[hip,[cx,top[1]+4],W.tr+6],[shL,shR,8],[[cx,top[1]],[cx,top[1]-L.nk],6],
    [hR,lR.kn,W.th],[lR.kn,lR.an,W.sh],[hL,lL.kn,W.th],[lL.kn,lL.an,W.sh],
    [shR,aR.el,W.ua],[aR.el,aR.ha,W.fa],[shL,aL.el,W.ua],[aL.el,aL.ha,W.fa]];
  let s=capsules(segs.slice(0,7));
  s+=`<circle cx="${cx}" cy="${f1(head[1])}" r="${L.hd+1.5}" class="bo"/><circle cx="${cx}" cy="${f1(head[1])}" r="${L.hd}" class="bi"/>`;
  const back=def.view==="back";
  const bar=(a,b,w,cls)=>`<path d="${ln(a,b)}" stroke-width="${w}" class="${cls}"/>`;
  const mt=(m,cls)=>{ // tronco
    const y=t=>hip[1]-L.tr*t;
    if(m==="chest"&&!back) s+=bar([cx-9,y(.78)],[cx-3,y(.78)],7,cls)+bar([cx+3,y(.78)],[cx+9,y(.78)],7,cls);
    if(m==="abdominals"&&!back) s+=bar([cx,y(.15)],[cx,y(.55)],8,cls);
    if((m==="lats"||m==="middle back")&&back) s+=bar([cx-8,y(.35)],[cx-10,y(.8)],7,cls)+bar([cx+8,y(.35)],[cx+10,y(.8)],7,cls);
    if(m==="traps"&&back) s+=bar([cx-8,y(.95)],[cx+8,y(.95)],5,cls);
    if(m==="lower back"&&back) s+=bar([cx-4,y(.08)],[cx+4,y(.08)],6,cls);
    if((m==="glutes")) s+=bar([cx-6,hip[1]+3],[cx+6,hip[1]+3],7,cls);
  };
  const ml=(m,cls)=>{ // membros
    const pr=(A,B,a,b,w)=>bar([lerp(A[0],B[0],a),lerp(A[1],B[1],a)],[lerp(A[0],B[0],b),lerp(A[1],B[1],b)],w,cls);
    if(m==="shoulders"){s+=pr(shR,aR.el,0,.3,6)+pr(shL,aL.el,0,.3,6)}
    if(m==="biceps"&&!back){s+=pr(shR,aR.el,.35,.9,5)+pr(shL,aL.el,.35,.9,5)}
    if(m==="triceps"&&back){s+=pr(shR,aR.el,.35,.9,5)+pr(shL,aL.el,.35,.9,5)}
    if(m==="forearms"){s+=pr(aR.el,aR.ha,.1,.6,4)+pr(aL.el,aL.ha,.1,.6,4)}
    if(m==="quadriceps"&&!back){s+=pr(hR,lR.kn,.15,.9,8)+pr(hL,lL.kn,.15,.9,8)}
    if(m==="hamstrings"&&back){s+=pr(hR,lR.kn,.25,.9,8)+pr(hL,lL.kn,.25,.9,8)}
    if(m==="abductors"){s+=bar([hR[0]+5,hR[1]-2],[lR.kn[0]+3,lR.kn[1]],5,cls)+bar([hL[0]-5,hL[1]-2],[lL.kn[0]-3,lL.kn[1]],5,cls)}
    if(m==="calves"&&back){s+=pr(lR.kn,lR.an,.1,.55,6)+pr(lL.kn,lL.an,.1,.55,6)}
  };
  sec.forEach(m=>mt(m,"ms")); prim.forEach(m=>mt(m,"mp"));
  sec.filter(m=>!["shoulders","biceps","triceps","forearms"].includes(m)).forEach(m=>ml(m,"ms"));
  prim.filter(m=>!["shoulders","biceps","triceps","forearms"].includes(m)).forEach(m=>ml(m,"mp"));
  s+=capsules(segs.slice(7));
  sec.filter(m=>["shoulders","biceps","triceps","forearms"].includes(m)).forEach(m=>ml(m,"ms"));
  prim.filter(m=>["shoulders","biceps","triceps","forearms"].includes(m)).forEach(m=>ml(m,"mp"));
  return {svg:s,hands:[aR.ha,aL.ha],feet:[lR.an,lL.an]};
}

function frame(def,t,prim,sec){
  t=((t%1)+1)%1;
  const P=def.poses, n=P.length;
  let pose;
  if(n===2){const e=def.hold?.5-.5*Math.cos(t*2*Math.PI):.5-.5*Math.cos(t*2*Math.PI); pose=mixPose(P[0],P[1],e)}
  else{const x=t*n, i=Math.floor(x)%n, f=x-Math.floor(x), e=.5-.5*Math.cos(f*Math.PI); pose=mixPose(P[i],P[(i+1)%n],e)}
  let s=`<path d="${PR.floor}" class="fl"/>`;
  (def.prop||[]).forEach(d=>s+=`<path d="${d}" class="ap"/>`);
  if(def.view==="front"||def.view==="back"){
    const r=drawFront(pose,def,prim,sec);
    (def.cables||[]).forEach((c,i)=>s+=`<path d="${ln(c,r.hands[i])}" class="cb"/>`);
    if(def.cablesTop) r.hands.forEach(h=>s+=`<path d="${ln([h[0],8],h)}" class="cb"/>`);
    s+=r.svg;
    if(def.bar) s+=`<path d="${ln([r.hands[1][0]-10,r.hands[1][1]],[r.hands[0][0]+10,r.hands[0][1]])}" class="ap" stroke-width="3"/>`;
    if(def.kit) r.hands.forEach(h=>s+=KIT[def.kit](h.map(v=>+f1(v))));
    return s;
  }
  const o=solve(pose);
  if(def.cable){const end=def.ankleCable?(o.G2?o.G2.an:o.G.an):o.A.ha; s+=`<path d="${ln(def.cable,end)}" class="cb"/>`}
  if(def.sled){const a=o.G.an, d=dir(o.G.sh-90); s+=`<path d="${ln([a[0]-d[0]*14+3,a[1]-d[1]*14-3],[a[0]+d[0]*18+3,a[1]+d[1]*18-3])}" class="ap" stroke-width="4"/>`}
  s+=drawSide(o,def,prim,sec);
  if(def.kit){
    const at=def.barOn==="sho"?o.sho:def.barOn==="hip"?[o.hip[0],o.hip[1]-10]:def.padOn==="ankle"?o.G.an:o.A.ha;
    s+=KIT[def.kit](at.map(v=>+f1(v)));
  }
  return s;
}

const CSS=`.exanim .bo{stroke:#ECECF2;fill:none;stroke-linecap:round}
.exanim circle.bo{fill:#ECECF2;stroke:none}
.exanim .bi{stroke:#16161C;fill:none;stroke-linecap:round}
.exanim circle.bi{fill:#16161C;stroke:none}
.exanim .mp{stroke:#C6F432;fill:none;stroke-linecap:round}
.exanim .ms{stroke:#FF5E7E;fill:none;stroke-linecap:round;opacity:.9}
.exanim .ap{stroke:#7A7A88;stroke-width:2.4;fill:none;stroke-linecap:round;stroke-linejoin:round}
.exanim .fl{stroke:#3A3A44;stroke-width:2;fill:none}
.exanim .cb{stroke:#7A7A88;stroke-width:1.2;stroke-dasharray:3 3;fill:none}
.exanim .pl{stroke:#B9B9C6;stroke-width:2.2;fill:#16161C}`;

function css(){if(!document.getElementById("exanim-css")){const st=document.createElement("style");st.id="exanim-css";st.textContent=CSS;document.head.appendChild(st)}}
/* quadro parado do meio do movimento, para a lista */
const ILU={"Supino reto com barra": ["supino-reto-com-barra", "Bench Press", 1], "Supino na máquina, pegada neutra": ["supino-na-maquina-pegada-neutra", "Machine Bench Press", 1], "Supino com halteres": ["supino-com-halteres", "Bench Press Dumbbell", 1], "Crucifixo na máquina (voador)": ["crucifixo-na-maquina-voador", "Dumbbell Flys", 0], "Crossover no cabo": ["crossover-no-cabo", "Cable Crossover", 1], "Flexão de braço": ["flexao-de-braco", "Push Ups", 1], "Puxada frontal": ["puxada-frontal", "Underhand Pull downs", 0], "Remada baixa, pegada neutra": ["remada-baixa-pegada-neutra", "Seated Cable Rows", 1], "Remada curvada com barra": ["remada-curvada-com-barra", "Reverse Grips Bent Over Barbell Rows", 0], "Remada na máquina com apoio no peito": ["remada-na-maquina-com-apoio-no-peito", "T-Bar Rows", 0], "Pulldown com braço estendido": ["pulldown-com-braco-estendido", "Straight Arm Push Down", 1], "Desenvolvimento com halteres": ["desenvolvimento-com-halteres", "Seated Military Press", 0], "Desenvolvimento na máquina": ["desenvolvimento-na-maquina", "Seated Military Press", 0], "Elevação lateral no cabo": ["elevacao-lateral-no-cabo", "Lateral Dumbbell Raises", 0], "Elevação lateral com halteres": ["elevacao-lateral-com-halteres", "Lateral Dumbbell Raises", 1], "Crucifixo inverso na máquina": ["crucifixo-inverso-na-maquina", "Seated Rear Lateral Cable Raise", 0], "Rosca direta com barra": ["rosca-direta-com-barra", "Biceps Curls with Barbell", 1], "Rosca na máquina (Scott)": ["rosca-na-maquina-scott", "Preacher Curl with Machine", 1], "Rosca alternada com halteres": ["rosca-alternada-com-halteres", "Alternating Bicep Curl with Dumbbell", 1], "Rosca martelo, pegada neutra": ["rosca-martelo-pegada-neutra", "Biceps Hammer Curl with Dumbbell", 1], "Tríceps na corda": ["triceps-na-corda", "Triceps Pushdown with Rope and Cable", 1], "Tríceps testa com barra": ["triceps-testa-com-barra", "Lying Triceps Press with Barbell", 1], "Tríceps na máquina": ["triceps-na-maquina", "Triceps Extensions using Machine", 1], "Mergulho no banco": ["mergulho-no-banco", "Bench Dips", 1], "Tríceps coice no cabo": ["triceps-coice-no-cabo", "Triceps Kickback with Dumbbell", 0], "Agachamento livre com barra": ["agachamento-livre-com-barra", "Barbell Squat", 1], "Leg press": ["leg-press", "Leg Press", 1], "Hack na máquina": ["hack-na-maquina", "Hack Squat Machine", 1], "Cadeira extensora": ["cadeira-extensora", "Leg Extensions", 1], "Mesa flexora": ["mesa-flexora", "Lying Leg Curl Machine", 1], "Stiff com halteres": ["stiff-com-halteres", "Romanian Dead Lift", 0], "Panturrilha na máquina": ["panturrilha-na-maquina", "Standing Calf Raises using Machine", 1], "Elevação pélvica": ["elevacao-pelvica", "Bridging", 0], "Cadeira abdutora": ["cadeira-abdutora", "Thigh Abductor", 1], "Glúteo no cabo (coice)": ["gluteo-no-cabo-coice", "One Legged Cable Kickback", 1], "Afundo com halteres": ["afundo-com-halteres", "Dumbbell Lunges", 1], "Prancha lateral": ["prancha-lateral", "Side Plank", 1], "Abdominal curto (curl-up)": ["abdominal-curto-curl-up", "Crunches", 0], "Abdominal na máquina": ["abdominal-na-maquina", "Seated Ab Crunch with Cable", 0], "Elevação de pernas deitada": ["elevacao-de-pernas-deitada", "Flat Bench Leg Raises", 1], "Abdominal bicicleta": ["abdominal-bicicleta", "Air Bike", 1]};
/* Ilustrações Everkinetic (github.com/everkinetic/data), CC BY-SA 4.0, cores invertidas para o tema escuro. [arquivo, nome original, 1 = mesmo exercício / 0 = exercício parecido] */
/* animações de 6 quadros geradas a partir dos dois desenhos (articulando ombros, cotovelos, quadris e joelhos): [largura, altura] de cada quadro */
const ANIM={"abdominal-curto-curl-up": [380, 177], "abdominal-na-maquina": [178, 380], "afundo-com-halteres": [232, 380], "cadeira-abdutora": [311, 380], "cadeira-extensora": [259, 380], "crossover-no-cabo": [373, 380], "crucifixo-inverso-na-maquina": [380, 303], "crucifixo-na-maquina-voador": [322, 380], "desenvolvimento-com-halteres": [373, 380], "desenvolvimento-na-maquina": [373, 380], "elevacao-de-pernas-deitada": [380, 323], "elevacao-lateral-com-halteres": [378, 380], "elevacao-lateral-no-cabo": [378, 380], "elevacao-pelvica": [380, 218], "flexao-de-braco": [380, 230], "gluteo-no-cabo-coice": [242, 380], "leg-press": [380, 253], "mergulho-no-banco": [380, 272], "mesa-flexora": [380, 217], "pulldown-com-braco-estendido": [186, 380], "puxada-frontal": [190, 380], "remada-baixa-pegada-neutra": [380, 240], "remada-curvada-com-barra": [372, 380], "remada-na-maquina-com-apoio-no-peito": [376, 380], "rosca-alternada-com-halteres": [256, 380], "rosca-direta-com-barra": [380, 315], "rosca-martelo-pegada-neutra": [207, 380], "supino-com-halteres": [351, 380], "supino-na-maquina-pegada-neutra": [328, 380], "supino-reto-com-barra": [363, 380], "triceps-coice-no-cabo": [342, 380], "triceps-na-maquina": [244, 380]};
function ilustracao(ex){const i=ex&&ILU[ex.n];if(!i)return null;const q=ANIM[i[0]];return {inicio:`ilustracoes/${i[0]}-1.webp`,fim:`ilustracoes/${i[0]}-2.webp`,titulo:i[1],igual:!!i[2],anim:q?{src:`ilustracoes/${i[0]}-anim.webp`,ar:q[0]/q[1]}:null}}
function sprite(il,lazy){return `<i class="sprw"><i class="spr" style="--ar:${il.anim.ar.toFixed(4)}"><img src="${il.anim.src}" alt=""${lazy?' loading="lazy"':''}></i></i>`}
function slug(n){return n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
function thumb(ex){const il=ilustracao(ex);if(il&&il.anim)return sprite(il,true);if(il)return `<i class="ilut"><img src="${il.inicio}" alt="" loading="lazy"><img class="f2" src="${il.fim}" alt="" loading="lazy"></i>`;return ex&&ex.n?`<img src="ex3d/${slug(ex.n)}.webp" alt="" loading="lazy" onerror="this.outerHTML=window.EXERCICIOS.miniatura(window.EXERCICIOS.achar('${ex.n.replace(/'/g,"")}')||{})">`:miniatura(ex)}
function miniatura(ex){const def=AN[ex.an]; if(!def) return ""; css();
  return `<svg class="exanim" viewBox="0 0 200 160" aria-hidden="true">${frame(def,.25,ex.mu[0],ex.mu[1])}</svg>`}
/* liga a animação num <svg>; devolve função para parar */
function animar(svg,ex){
  const def=AN[ex.an]; if(!def){svg.innerHTML="";return ()=>{}}
  svg.setAttribute("viewBox","0 0 200 160"); svg.classList.add("exanim");
  css();
  const prim=ex.mu[0], sec=ex.mu[1], dur=(def.walk?1.6:def.hold?4:2.8)*1000;
  const reduz=matchMedia("(prefers-reduced-motion: reduce)").matches;
  let raf=0, t0=performance.now(), vivo=true;
  const go=now=>{ if(!vivo) return; if(!svg.isConnected&&now-t0>1000){vivo=false;return} svg.innerHTML=frame(def,((now-t0)%dur)/dur,prim,sec); if(!reduz) raf=requestAnimationFrame(go) };
  if(reduz) svg.innerHTML=frame(def,.5,prim,sec); else raf=requestAnimationFrame(go);
  return ()=>{vivo=false;cancelAnimationFrame(raf)};
}

/* utilidades para o app */
const TODOS=Object.entries(LIB).flatMap(([m,a])=>a.map(x=>({...x,m})));
const achar=n=>TODOS.find(x=>x.n===n);
function cuidados(nome,flags){const r=REGRAS[nome]||{};return flags.filter(f=>r[f]).map(f=>({f,lesao:LNOME[f],...r[f],fonte:FONTES[r[f].f]}))}
const fotoUrl=(f,w=640)=>"https://commons.wikimedia.org/wiki/Special:FilePath/"+encodeURIComponent(f.replace(/ /g,"_"))+"?width="+w;
const fotoPagina=f=>"https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(f.replace(/ /g,"_"));
const LIC={"CC BY 2.0":"https://creativecommons.org/licenses/by/2.0/","CC BY-SA 2.0":"https://creativecommons.org/licenses/by-sa/2.0/","CC BY-SA 3.0":"https://creativecommons.org/licenses/by-sa/3.0/","CC BY-SA 4.0":"https://creativecommons.org/licenses/by-sa/4.0/","CC0":"https://creativecommons.org/publicdomain/zero/1.0/","CC BY 4.0":"https://creativecommons.org/licenses/by/4.0/"};

window.EXERCICIOS={solve,mixPose,ik,dir,Lseg:L,miniatura,thumb,ilustracao,sprite,LIB,REGRAS,FONTES,MNOME,LESAO,LNOME,AN,TODOS,achar,cuidados,animar,frame,fotoUrl,fotoPagina,LIC};
})();
