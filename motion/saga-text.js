/* SAGA – dialogi skutków i spotkań pobocznych (motion/saga.js). Czyste dane, format DLG: {klucz:{t, o:[[tekst, następnik, zażyłość]]}}.
   Następnik '__saga:<decyzja>' wraca do saga.choose(). Kwestia do 260 znaków, 1–3 odpowiedzi (sprawdza test/chronicle/saga.mjs).
   Każdy mówi we własnym interesie:
     Odda    – mierniczka z Portu Mgieł; chce katedry, liczy milimetry, nie wierzy w legendy, tylko w nacięcia
     Ksawer  – odzysk i złom; woli nie wiedzieć, kto był na pokładzie
     Bolko   – dyżurny Arki Siewnej; uprzejmy, przestraszony, pilnuje regulaminu i kozy
     Rada Korwin – prefekt Dominium; księgowość strat, zero przeprosin, mówi „pan”
     Jaga    – osadniczka na stworzonym świecie, wybrana, bo akurat zbierała chrust
     strażnicy konstelacji – każdy broni czegoś, co dostawał od zniszczonego ludu */

export const SPK = {
 odda:{who:'saga_odda',name:'Odda',title:'Mierniczka z Portu Mgieł'},
 ksawer:{who:'saga_ksawer',name:'Ksawer',title:'Odzysk i złom'},
 bolko:{who:'saga_bolko',name:'Bolko',title:'Dyżurny Arki Siewnej'},
 korwin:{who:'saga_korwin',name:'Rada Korwin',title:'Prefekt Dominium'},
 jaga:{who:'saga_jaga',name:'Jaga',title:'Osadniczka'},
 orion:{who:'saga_orion',name:'Orion, Olbrzym Pasa',title:'Łowca Trzech Gwiazd'}
};

export const T_ODDA = {
 o1:{t:'Przygaś się trochę, wzbijasz mi kurz. Odda, pomiary z Portu Mgieł. Mierzę go dziewiąty miesiąc. Ręka z ostrzem, płaszcz, wszystko na miejscu. Tylko twarzy nie ma. Ktoś ją wybił. Od środka.',
  o:[['Od środka?','o2',0],['Czyj to pomnik?','o3',0]]},
 o2:{t:'Rysy idą na zewnątrz. Coś tam siedziało i wyszło przez własną twarz. W dłoni jest wnęka na ostrze. Przyłóż swoje. Delikatnie, mam na niego umowę do końca roku.',
  o:[['(przyłóż ostrze do wnęki)','o4',0]]},
 o3:{t:'Port twierdzi, że niczyj, bo kamień jest starszy od gwiazd, a wtedy nie miał kto rzeźbić. Ja mam zdjęte wymiary i swoje podejrzenia. Przyłóż ostrze do wnęki w dłoni.',
  o:[['(przyłóż ostrze do wnęki)','o4',0],['To nie ja.','o2',0]]},
 o4:{t:'Co do milimetra. To nie przodek, to twoja dłoń. Na nadgarstku nacięcia, czterdzieści jeden, każde starsze od następnego. Niżej kamień jest starty, mogło być więcej. Ja liczę kreski. Co ty liczyłeś?',
  o:[['Nie pamiętam żadnego.','o5',0],['Kto je wycinał?','o6',0]]},
 o6:{t:'Kąt się zgadza z twoją lewą ręką. Czyli wiedziałeś, że zapomnisz, i zostawiałeś sobie rachunek. Porządny nawyk. Ja też zapisuję, komu pożyczam.',
  o:[['Co z tym zrobisz?','o5',0]]},
 o5:{t:'Ogłoszę. Będzie katedra dla mnie i pielgrzymi dla ciebie. Mogę też zgasić lampy i oddać Portowi puste arkusze. Zapłacą mniej, ale zapłacą. To twoja twarz, ty mówisz.',
  o:[['Ogłoś to.','__saga:posag_announce',0],['Zgaś lampy.','__saga:posag_hide',0],['Muszę pomyśleć.',null,0]]}
};
export const T_ODDA_AFTER = {
 announce:{o1:{t:'Wczoraj było sześćdziesięciu. Ktoś przywiózł drabinę, żeby dosięgnąć nacięć. Zabrałam. Sprzedaję bilety, bo inaczej by go rozebrali na pamiątki.',o:[['Dobrze.',null,0],['O co pytają?','o2',0]]},
  o2:{t:'Czy wtedy też niszczyłeś. Mówię, że na nadgarstku są nacięcia, a nie odpowiedzi. Jeden pan się popłakał i poprosił o zwrot za bilet.',o:[['Oddałaś mu?','o3',0]]},
  o3:{t:'Połowę.',o:[['(odleć)',null,0]]}}
};

export const T_KSAWER = {
 k1:{t:'Ksawer, odzysk i złom. Statek jest porzucony, kryształ trzyma go za cztery kotwy. Zetnij wszystko jednym dużym cięciem, kadłub pęknie, dzielimy się po połowie. Szkoda dnia na dłubanie.',
  o:[['Ktoś tam puka.','k2',0],['Kto był na pokładzie?','k2',0]]},
 k2:{t:'Kadłub stygnie, to stuka. No dobrze, stuka rytmicznie. Wolę nie wiedzieć za dużo przed robotą, potem źle śpię. Kanał jest otwarty, jak musisz, to posłuchaj.',
  o:[['(otwórz kanał)','b1',0],['Zostaw mi ten statek.',null,0]]},
 b1:{t:'Halo? Bolko, dyżurny Arki Siewnej. Śpi tu trzysta dwanaście osób i czuwa jedna koza. Kadłub ma dwa palce grubości. Kotwy proszę zbijać Błyskiem, pojedynczo. Dużego ostrza nie wytrzymamy.',
  o:[['Kotwy po kolei. Trzymaj się.','__saga:arka_start',0],['Wezwę holownik Gildii. (80 materii)','__saga:arka_tow',0]]}
};
export const T_BOLKO_WAIT = {
 b1:{t:'Dalej tu jesteśmy. Koza zjadła instrukcję ewakuacji, więc improwizuję. Błyskiem, po jednej kotwie, i proszę z daleka od kadłuba.',
  o:[['Robię.','__saga:arka_start',0],['Wezwę holownik Gildii. (80 materii)','__saga:arka_tow',0]]}
};
export const T_BOLKO_POOR = {
 b1:{t:'Gildia mówi, że osiemdziesiąt materii z góry, i że nie da się na raty. Pytałem dwa razy. To może jednak te kotwy, po jednej?',
  o:[['Po jednej. Robię.','__saga:arka_start',0]]}
};
export const T_ARKA_FREE = {
 b2:{t:'Drgnęła! Przepraszam, krzyczę. Budzę pierwszą zmianę. Spali od czasu, kiedy tu były inne gwiazdy, więc proszę mi powiedzieć tak po prostu: gdzie się teraz mieszka?',
  o:[['W Porcie Mgieł. Mają molo.','__saga:arka_velin',0],['W Studniach Ochry. Brakuje im rąk.','__saga:arka_sarga',0]]}
};
export const T_ARKA_LOST = {
 k3:{t:'No i jest porzucony. Mówiłem? Pukanie też ustało. Twoja połowa, równo odliczona. Nie patrz na mnie, ja tylko mówiłem, którędy szybciej.',
  o:[['(weź materię)','__saga:arka_scrap_take',0],['Zabierz to ode mnie.','__saga:arka_scrap_leave',0]]}
};
export const T_ARKA_TOW = {
 b3:{t:'Holownik ciągnął równo, tylko dziób nie wiedział. Mamy sto pięćdziesiąt sześć kapsuł. Druga połowa została w kotwach. Koza jest. Proszę się nie gniewać, że zaczynam od kozy.',
  o:[['Zabierz ich do Portu Mgieł.','__saga:arka_tow_done',0]]}
};

export const T_KORWIN = {
 p1:{t:'Rada Korwin, prefekt Dominium. Wiozę biały znacznik, proszę do niego nie strzelać. Lewiatan zabrał mi dziewięć okrętów. Pan jemu zabrał wszystko, sam. Policzyłam dwa razy.',
  o:[['Czego chcecie?','p2',0],['Zajmujecie cudze osady.','p3',0]]},
 p3:{t:'Zajmujemy, bo tam jest woda, a moi ludzie też piją. Nie przyleciałam się tłumaczyć. Przyleciałam podzielić robotę, bo sama jej nie udźwignę.',
  o:[['Jaką robotę?','p2',0]]},
 p2:{t:'Serce Pustki rośnie. Moje okręty staną na straży przy czarnej dziurze Wrata, a pan przestanie je zestrzeliwać. To nie przyjaźń. To umowa na czas określony.',
  o:[['Zgoda.','__saga:pakt_truce',0],['Najpierw oddajcie osadę.','__saga:pakt_terms',0],['Nie.','__saga:pakt_refuse',0]]}
};
export const T_KORWIN_TERMS = freed=>({
 p4:{t:freed?'Dobrze. '+freed+'. Wojsko wychodzi przed nocą, sześć beczek wody zabieramy ze sobą, reszta zostaje. Pan targuje się jak kwatermistrz. To był komplement.'
   :'Nie trzymam dziś żadnej, wszystkie pan odbił albo obronił. Zapiszę jednak, że pan pytał. Rzadko ktoś pyta. Okręty ruszają.',
  o:[['Pilnujcie Wraty.',null,0]]}
});
export const T_KORWIN_AFTER = {
 refused:{p5:{t:'Rozumiem. Postawię tam okręty tak czy inaczej, tylko mniej. Proszę za jakiś czas polecieć i zobaczyć, ile zostało. Nie mówię tego złośliwie. Ktoś powinien policzyć.',
  o:[['(milcz)',null,0]]}},
 truce:{p5:{t:'Podpis dziś, okręty dziś. Jeśli pana ludzie zapytają, dlaczego pan z nami rozmawia, proszę zwalić na mnie. Jestem przyzwyczajona.',
  o:[['Pilnujcie Wraty.',null,0]]}}
};
export const KORWIN_BROKEN = 'Korwin: „Umowa trwała krótko. Zapisuję, kto strzelił pierwszy.”';

export const T_JAGA = names=>({
 n1:{t:'Jaga. Zbierałam chrust, kiedy były wybory, więc wybrali mnie. Świat działa, dziękujemy. Rzeka płynie kawałek pod górę, ale młyn już przestawiliśmy. Na mapach mamy tylko numer. Jak to nazwać?',
  o:names.map((n,i)=>[n+'.','__saga:nazwa_'+i,0])}
});
export const T_JAGA_AFTER = name=>({
 n2:{t:name+'. Zapisane na tablicy, kreda się skończyła, więc już nie zmienimy. Dzieci chciały „Jaga”. Udaję, że mi nie zależy.',
  o:[['Dobrze tu macie.','n3',0],['(odleć)',null,0]]},
 n3:{t:'Byle nikt nie przyleciał poprawiać. Bez urazy. Ludzie z innych światów opowiadają o ostrzu. Mówię im, że nasze niebo jest całe, i pukam w drewno.',
  o:[['(odleć)',null,0]]}
});

export const T_COLLAR = {
 c1:{t:'Pokaż. Tak, to jego. Zgryziona po lewej, bo zawsze ciągnął w lewo. Nic nie mów. Uprzedzałem, że nie musisz.',
  o:[['(podaj obrożę)','c2',0]]},
 c2:{t:'Między drugą a trzecią gwiazdą Pasa jest puste miejsce. Trzymałem je na coś innego, ale to było dawno. Tam go położę. Zajrzyj czasem. On lubi, kiedy ktoś wraca.',
  o:[['Zajrzę.','__saga:obroza',0]]}
};

/* strażnik odwrócony plecami: kto, czego mu brakuje, co musiałby zobaczyć */
export const GUARDIAN = {nemea:'cygnus',sarga:'leo',velin:'cassio',settlers:'polaris'};
const REFUSE = {
 cygnus:{a:'Mówię do ciebie plecami, bo inaczej bym nie mówił. Co jesień sypali na polach ziarno dla moich kluczy. Tej jesieni klucze wróciły głodne. Nie przysięgam komuś, kto o tym nie pomyślał.',
  b:'Z Przystani Korzeni ktoś jeszcze leci, konwojem. Doprowadź go żywego. Albo obroń ich osadę, kiedy świat odrośnie. Wtedy zobaczę, czy pamiętam, jak się obraca.'},
 leo:{a:'Nie wyzywam cię na pojedynek, bo pojedynek to zaszczyt. Ludzie ze Studni Ochry mieli jedną zasadę: gościowi wody się nie liczy. Byłeś ich gościem.',
  b:'Ocalałych odprowadza się pieszo, dowódco. Znajdź ich konwój i leć obok, aż dolecą. Albo stań przed ich osadą, gdy przyjdą bestie. Honoru nie zwracam na słowo.'},
 cassio:{a:'Port Mgieł czyścił mi lustra. Solą, co drugi wtorek. Od wczoraj widzę w nich tylko siebie i po raz pierwszy mnie to nudzi. Odejdź.',
  b:'Ich statki gdzieś krążą bez portu. Odprowadź choć jeden konwój ocalałych albo obroń przystań, gdy odrośnie. I nie przynoś kwiatów. Kwiaty przynoszą winni.'},
 polaris:{a:'Świeciłem im. Mieli tam jedną lampę i mnie. Zrobiłeś ten świat i sam go zgasiłeś, a oni zdążyli się wprowadzić. Nie wiem, komu mam teraz świecić.',
  b:'Zrób im nowy. Albo odprowadź tych, co zdążyli wsiąść. Latarnię zostawię zapaloną, ale nie dla ciebie.'}
};
export const T_REFUSE = id=>({
 r1:{t:REFUSE[id].a,o:[['Co mogę zrobić?','r2',0],['Rozumiem.',null,0]]},
 r2:{t:REFUSE[id].b,o:[['Dobrze.',null,0]]}
});
export const T_FORGIVE = {
 cygnus:{f1:{t:'Dolecieli. Dwie kozy stanęły na moim skrzydle, jakby to był most. Nie wybaczam, to nie moje do wybaczania. Ale mogę się znów odwrócić. Mów.',o:[['Dziękuję.',null,0]]}},
 leo:{f1:{t:'Widziałem. Leciałeś z boku i nie kazałeś sobie dziękować. To za mało na sojusz i dość na rozmowę. Siadaj, wojowniku.',o:[['Dziękuję.',null,0]]}},
 cassio:{f1:{t:'W środkowym lustrze znowu ktoś macha. Krzywo wyczyszczone, więc na pewno ich robota. Możesz podejść. Nie za blisko, robisz smugi.',o:[['Dziękuję.',null,0]]}},
 polaris:{f1:{t:'Świeci się u nich. Jedna lampa, ta sama co zawsze. Dobrze. Znowu wiem, w którą stronę patrzeć. Możesz usiąść obok.',o:[['Dziękuję.',null,0]]}}
};

/* wahanie: planeta odzywa się, gdy ładujesz cięcie albo czarną dziurę; po fakcie zostaje jedno zdanie Meridiana */
export const PLEA = {
 nemea:['NEMEA NADAJE','„Przystań Korzeni do ostrza. U nas jest właśnie obiad.”'],
 sarga:['SARGA NADAJE','„Studnie Ochry do ostrza. Pod tobą jest sześć osad. Policz.”'],
 velin:['VELIN NADAJE','„Port Mgieł. Latarnia mruga do ciebie. To nie jest powitanie.”'],
 settlers:['OSADNICY NADAJĄ','„Tu ci, których tu wpuściłeś. Przestań celować, proszę.”']
};
export const SPARED = ['Opuściłem ostrze. Latarnie dalej mrugają.','Ktoś na dole policzył do sześciu i odetchnął.'];
export const AFTER_DOUBT = ['Mrugali do mnie. Widziałem to.','Światła jeszcze lecą. Nie mają dokąd.','Ręka wiedziała. Ja nie zapytałem.'];
