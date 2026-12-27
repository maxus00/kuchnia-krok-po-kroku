// Exact synthetic fixtures proven by staged server tests; not safety/medical certification.
const steps=[{title:'Mycie',instruction:'Umyj ręce, przybory i powierzchnie robocze.'},{title:'Mycie',instruction:'Umyj owoce i warzywa pod bieżącą wodą.'},{title:'Krojenie',instruction:'Pokrój owoce.'},{title:'Mieszanie',instruction:'Wymieszaj składniki.'},{title:'Podanie',instruction:'Podaj od razu.'}];
const good={title:'Sałatka owocowa',ingredients:[{name:'jabłka',amount:'200 g'},{name:'jogurt naturalny pasteryzowany',amount:'100 g'}],steps};
const bread={title:'Chleb pszenny',ingredients:[{name:'mąka pszenna',amount:'500 g'},{name:'woda',amount:'330 ml'},{name:'sól',amount:'8 g'},{name:'drożdże suche',amount:'7 g'}],steps:[
{title:'Higiena',instruction:'Umyj ręce, przybory i powierzchnie robocze.'},
{title:'Przygotowanie',instruction:'Nie próbuj surowej mąki ani ciasta.'},
{title:'Wyrabianie',instruction:'Wymieszaj składniki i wyrób ciasto.'},
{title:'Wyrastanie',instruction:'Odstaw ciasto do wyrośnięcia na około godzinę.'},
{title:'Formowanie',instruction:'Uformuj niewielkie bochenki.'},
{title:'Pieczenie',instruction:'Piecz w nagrzanym piekarniku w temperaturze 200°C przez około 40 minut.'},
{title:'Kontrola',instruction:'Sprawdź pełne wypieczenie w środku; jeśli potrzeba, piecz dalej. Nie jedz niedopieczonego ciasta.'},
{title:'Chłodzenie',instruction:'Umyj ręce i przybory po kontakcie z surowym ciastem. Ostudź na kratce.'}]};
const soup={title:'Zupa warzywna',ingredients:[{name:'woda',amount:'1000 ml'},{name:'marchew',amount:'300 g'},{name:'ziemniaki',amount:'300 g'}],steps:[
{title:'Higiena',instruction:'Umyj ręce, przybory i powierzchnie robocze.'},
{title:'Mycie',instruction:'Umyj warzywa pod bieżącą wodą.'},
{title:'Krojenie',instruction:'Obierz i pokrój warzywa; usuń części nieprzeznaczone do jedzenia.'},
{title:'Gotowanie',instruction:'Zalej składniki wodą i doprowadź do wrzenia.'},
{title:'Gotowanie',instruction:'Gotuj do pełnej miękkości wszystkich warzyw.'},
{title:'Podanie',instruction:'Podaj od razu. Resztki schłodź i umieść w lodówce możliwie szybko.'}]};
const roll={...bread,title:'Rogaliki drożdżowe bez nadzienia i jajek',steps:bread.steps.map((x,i)=>i===4?{...x,instruction:'Uformuj małe rogaliki bez nadzienia.'}:x)};
export const RECIPE_TEMPLATES=Object.freeze([good,bread,soup,roll]);
