// Osobowości i rozmowy postaci-matek konstelacji. Format węzła: {t:'kwestia postaci', o:[['wybór bohatera', 'następny węzeł'|null, +zażyłość]]}
export const DLG={
ursa:{greet:'Rrr… Kto śmie budzić Niedźwiedzia na Lodowym Tronie?',
 barks:['Mrrr… śniła mi się wielka beczka miodu z komet.','Zimno? To nie zimno. To po prostu cisza z kolcami.','Nie hałasuj. Lód pamięta każdy krok.'],
 tree:{
 start:{t:'Rrr… Mały, złoty błysk. Pachniesz słońcem, a słońc już prawie nie ma. Czego chcesz od starego niedźwiedzia?',o:[['Jestem Meridian. Szukam sojuszników.','sojusz',1],['Czemu siedzisz na lodzie?','lod',0],['Nie będę przeszkadzał. Żegnaj.',null,0]]},
 lod:{t:'Bo lód nie ucieka. Wszystkie wielkie rzeczy uciekają: ciepło, światy, przyjaciele. Lód zostaje. Moje Sanie, ten Wielki Wóz, wiozły kiedyś światło przez całą noc. Teraz stoją, bo Pustka zjadła pół drogi.',o:[['Mogę odzyskać tę drogę.','sojusz',1],['Przykro mi.','start',1]]},
 sojusz:{t:'Rrr, sojusz? Wielu przychodziło z pięknymi słowami i znikało. Ty masz ostrze ze słońca, a to coś znaczy. Przynieś mi lód z trzech zamarzniętych światów, a otworzę ci mój szlak. Do tego czasu możesz tu odpocząć. Na mojej wyspie nikt nie zamarza.',o:[['Przyniosę. Słowo Meridiana.','slowo',2],['A jeśli nie wrócę?','nie',0]]},
 nie:{t:'Wtedy będę miał jedną opowieść mniej do wspominania. Ale pomyślę o tobie, kiedy będzie padał kosmiczny śnieg. Idź.',o:[['Wrócę.','slowo',1],['Do zobaczenia, Niedźwiedziu.',null,0]]},
 slowo:{t:'Dobry błysk. Pamiętaj: najpierw lód, potem miód. Rrr… a miód z komet jest naprawdę dobry.',o:[['Zapamiętam. Odpoczywaj.',null,1]]}}},
orion:{greet:'Stój, wędrowcze. Ten pas nosi trzy gwiazdy, a ja noszę ich ciężar.',
 barks:['Alnitak, Alnilam, Mintaka. Trzy światła, jedno serce.','Betelgeuza puchnie. Jeszcze kilka epok.','Polowanie nie polega na zabijaniu. Polega na cierpliwości.'],
 tree:{
 start:{t:'Stój, wędrowcze. Widzę w tobie dziecko Południka. Słońce, które cię stworzyło, było moim starym towarzyszem łowów. Powiedz, po co przyszedłeś w moje królestwo?',o:[['Chcę walczyć z Pustką. Pomożesz?','pustka',1],['Co to za ciężar, o którym mówisz?','ciezar',0],['Przechodzę. Pokój.',null,0]]},
 ciezar:{t:'Mój pas to trzy gwiazdy. Każda to starożytny pakt. Jeśli zgaśnie jedna, zgaśnie część mnie. Betelgeuza już drży. Widzę, jak umiera, i nie mogę jej uratować mieczem. Tylko pamiętać.',o:[['Może razem coś wymyślimy.','pustka',1],['Odważnie to znosisz.','start',1]]},
 pustka:{t:'Pustka ma bestie, które chodzą po jej brzegach. Jedna z nich zabrała mi ostatniego psa łowieckiego. Upoluj ją, a wrócisz z jej sercem i z moim słowem. Orion nie rzuca sojuszami na wiatr.',o:[['Przyjmuję łowy.','honor',2],['Muszę się przygotować.','honor',1]]},
 honor:{t:'Dobrze. Pamiętaj: łowca, który zabija z pychy, sam staje się zwierzyną. Idź w świetle, Meridianie.',o:[['Dziękuję, Orionie.',null,1]]}}},
rider:{greet:'Witaj, witaj! Najlepsze ceny w tej i we wszystkich sąsiednich galaktykach!',
 barks:['Mapy, materia, plotki! Plotki zawsze za darmo!','Mój koń przemierzył więcej galaktyk niż ty widziałeś snów.','Pustka Wolarza to tani zakręt. Dla przyjaciół.'],
 tree:{
 start:{t:'Arktur, do usług! Kupiec Wszechświata, Jeździec Kosmicznego Konia. Mam materię, mapy i kilka rzeczy, o które lepiej nie pytać. Czym mogę służyć, złoty przyjacielu?',o:[['Co dziś macie w ofercie?','oferta',0],['Opowiedz o swoim koniu.','kon',1],['Tylko się rozglądam.',null,0]]},
 oferta:{t:'Hm, hm… Mapy do ukrytych planet, paczki surowej materii, kilka kryształów światła. Sklep otworzę, jak tylko dowiozę ostatnią dostawę, bo wszystko, co miałem, zjadła Pustka. Wróć wkrótce, a dla przyjaciela będzie rabat!',o:[['Brzmi uczciwie. Wrócę.',null,1],['A plotki?','plotki',0]]},
 kon:{t:'Ha! Mój koń nazywa się Szlak. Jest starszy od połowy konstelacji i trzykroć uparty. Raz przeskoczył czarną dziurę, bo zobaczył na drugim brzegu pole kosmicznego owsa. Nie pytaj, czy owies tam był.',o:[['Był?','plotki',1],['Piękne zwierzę.','start',1]]},
 plotki:{t:'Plotki są za darmo. Orion poluje na bestię z Czarnej Dziury. Niedźwiedź marzy o miodzie, ale się do tego nie przyzna. A Kasjopeja podobno poszukuje lustra, bo ostatnie rozbiła, patrząc na siebie zbyt długo. Ha!',o:[['Dziękuję za plotki.',null,1]]}}},
cassio:{greet:'Klękaj… no dobrze, wystarczy ukłon. Jestem Kasjopeja, najpiękniejsza z gwiazd.',
 barks:['Moja korona świeci w pięciu miejscach naraz. Zazdrość to naturalna reakcja.','Czy mówiłam już, jak wyglądam dzisiaj? Fenomenalnie.','Morze mnie się boi. Ma ku temu powody.'],
 tree:{
 start:{t:'Aha. Złoty bohater z dalekiego Południka. Nie jesteś zły, choć brakuje ci stylu. Mów, czego chcesz od królowej.',o:[['Podziwiam twoją koronę, pani.','korona',1],['Podobno szukasz lustra.','lustro',0],['Nie mam czasu na dwór.',null,0]]},
 korona:{t:'Och, wreszcie ktoś z gustem! Pięć gwiazd, każda ma imię. Dwie wolę, trzy znoszę. Nie mów im tego. Są ambitne.',o:[['Nie powiem. Czy mogę ci pomóc?','lustro',1],['Masz piękny tron.','start',1]]},
 lustro:{t:'Plotkarz Arktur. Tak, rozbiło się moje ostatnie lustro. Jedyne, które nie kłamało. Przynieś mi nowe z wraku statku, a opowiem ci, czemu morze ciągle się mnie boi. To piękna i okropna historia, tak jak ja.',o:[['Przyniosę lustro, pani.','pakt',2],['Najpierw muszę zadbać o siebie.','pakt',0]]},
 pakt:{t:'Dobrze. Gwiezdna królowa nie prosi dwa razy. Wracaj z lustrem, a będziesz moim rycerzem. Tylko pamiętaj: ja jestem tą piękniejszą.',o:[['Oczywiście, pani.',null,1]]}}},
cygnus:{greet:'Cicho, podróżniku. Słyszysz? Droga Mleczna śpiewa.',
 barks:['Przejścia między gwiazdami są ciche. Trzeba umieć słuchać.','Moje skrzydła pamiętają każdy wiatr słoneczny.','Nie śpiesz się. Światło też nie zawsze się spieszy.'],
 tree:{
 start:{t:'Jestem Deneb, Łabędź Światła. Strażnik cichych ścieżek. Czuję, że niesiesz ogień, który nie jest twój. Ogień pożyczony. Czy jesteś gotów go oddać?',o:[['Co masz na myśli?','ogien',0],['Pokaż mi ciche przejścia.','przejscia',1],['Nie rozumiem. Żegnaj.',null,0]]},
 ogien:{t:'Słońce oddało ci swój płomień, bo wiedziało, że umiera. To dar i zobowiązanie. Gdy dojdziesz do końca drogi, zrozumiesz: światło musi wrócić do nocy, inaczej noc zgaśnie.',o:[['Wrócę je tam, gdzie jest potrzebne.','przejscia',2],['Zbyt ciężkie słowa.','start',0]]},
 przejscia:{t:'Leć za mną wzdłuż Drogi Mlecznej. W połowie drogi będzie miejsce, gdzie gwiazdy układają się w skrzydła. Tam przejdziesz bezpiecznie między Pustką a światem, bo nawet Pustka nie zrywa mojej ścieżki. Jeszcze nie.',o:[['Dziękuję, Denebie.',null,1]]}}},
lyra:{greet:'A, publiczność! Zagram ci pieśń o twoim własnym przybyciu!',
 barks:['Każda pieśń to wskazówka, tylko trzeba ją umieć odczytać.','Moja lutnia gra to, co gwiazdy szepczą w próżni.','Rym na „Meridian”? Wciąż szukam. Ale szukam z radością!'],
 tree:{
 start:{t:'Wega, Bard Lutni! Pieśniarz Kosmosu! Posłuchaj: „Przyszedł jasny, złoty gość, a za nim światło, cień i nosz…” Hm, nosz? Coś mi się psuje. Pomóż mi, bohaterze, z natchnieniem!',o:[['Spróbuj: „bohater i jego miecz”.','piesn',1],['Nie jestem poetą.','piesn',0],['Muszę lecieć. Przepraszam.',null,0]]},
 piesn:{t:'Ha! „Bohater i jego miecz”, nie, kapitalne! Zapiszę w nowej balladzie. Wiesz, że każda stara pieśń o konstelacjach jest zaszyfrowana? Trzy zwrotki, trzy wskazówki. Jedna mówi, gdzie śpi bestia z Czarnej Dziury.',o:[['Opowiedz tę pieśń.','wskazowka',1],['Zagraj coś wesołego.','wesola',1]]},
 wesola:{t:'Wesołego? Proszę bardzo! „Raz kometa z komarem…” A, nie, to nie jest dobry początek. Najpierw nastroję lutnię. Wrócisz za chwilę?',o:[['Wrócę. Graj.','start',1],['Do zobaczenia, bardzie.',null,0]]},
 wskazowka:{t:'Pierwsza zwrotka: „Tam, gdzie światło wygina się w krzywe lustro, śpi coś wielkiego i głodnego.” Domyślasz się, o czym mowa? Druga i trzecia zwrotka jeszcze mi się nie napisały. Wracaj z nowymi przygodami, a ułożymy resztę.',o:[['Wrócę po następne zwrotki.',null,2]]}}},
leo:{greet:'Lew wita gościa jak równego sobie. Czego szukasz w mojej krainie?',
 barks:['Honor jest walutą Lwa. Nie da się go ukraść.','Walcz uczciwie albo nie walcz wcale.','Moja grzywa to korona, której nikt mi nie nadał.'],
 tree:{
 start:{t:'Regulus, Serce Lwa. Widzę w twoich oczach ogień. Dobry ogień. Ale ogień bez honoru pali własnego pana. Powiedz, bohaterze, czym dla ciebie jest siła?',o:[['Służbą tym, którzy jej nie mają.','honor',2],['Narzędziem do zwycięstwa.','duma',0],['Nie lubię takich pytań.',null,0]]},
 honor:{t:'Rrr! Dobra odpowiedź. Taka, jaką dał mi mój ojciec, ostatni z poprzednich Lwów. Walcz jak sługa, nie jak tyran, a zyskasz sojusznika, który nigdy nie zna strachu.',o:[['Przyjmę twój sojusz z honorem.','pojedynek',2],['Czy możemy się zmierzyć?','pojedynek',1]]},
 duma:{t:'Zwycięstwo bez celu to pustka. A Pustka to nasz wróg. Nie rób z siebie jej sługi, przyjacielu. Pomyśl jeszcze raz.',o:[['Masz rację. Służba.','honor',1],['Zastanowię się.',null,0]]},
 pojedynek:{t:'Przyjdzie czas na pojedynek na arenie z konstelacji. Dziś jestem gościnny. Usiądź na mojej skale i opowiedz mi o tym, jak słońce zrobiło cię zbroją. Lwy lubią dobre opowieści.',o:[['Z przyjemnością.',null,1]]}}},
crux:{greet:'Cztery gwiazdy, jeden kierunek. Powiedz, dokąd płyniesz, a wskażę drogę.',
 barks:['Południe jest zawsze tam, gdzie wskazuje długi ramię Krzyża.','Zagubiony? To tylko znaczy, że szukasz.','Gwiazdy nie kłamią. Ludzie owszem.'],
 tree:{
 start:{t:'Acrux, Strażnik Krzyża. Nawigator Południa. Krótko: ty, złoty, wyglądasz na kogoś, kto leci, ale nie wie dokąd. Czy to prawda?',o:[['Szukam sposobu, by pokonać Pustkę.','kurs',1],['Lecę przed siebie.','kurs',0],['Nie twoja sprawa.',null,0]]},
 kurs:{t:'Pustka rośnie z czterech stron. Każdy z czterech rogów Krzyża strzeże jednego kierunku. Północ trzyma Polaris, wschód Orion, zachód Leo, a ja południe. Lecąc dookoła, zobaczysz, gdzie Pustka jest najsłabsza.',o:[['Pokaż mi swoją mapę.','mapa',1],['Dziękuję za radę.',null,1]]},
 mapa:{t:'Nie mam papieru, mam pamięć. Z południa: dwie planety lodowe, pole asteroid i jedna wielka czarna dziura z oczami. Stamtąd lepiej uciekać niż walczyć. Jeśli jednak wytrzymasz, po drugiej stronie czeka nagroda.',o:[['Zapamiętam.',null,2]]}}},
polaris:{greet:'Och! Ty jesteś ten Meridian! Ja… ja pilnuję latarni!',
 barks:['Latarnia musi świecić. Zawsze. Obiecałem.','Czy to prawda, że łamiesz planety? Jak to wygląda?!','Ja też kiedyś będę wielki. Za kilka eonów.'],
 tree:{
 start:{t:'Jestem Polaris, Mały Niedźwiadek! To znaczy… Strażnik Latarni Północy! Opiekuję się Gwiazdą Polarną, żeby nikt się nie zgubił. Prawie nikt. Ty naprawdę jesteś Meridian?',o:[['Tak, to ja. A ty jesteś dzielny.','dzielny',2],['Tak. Co robi latarnia?','latarnia',1],['Muszę lecieć, maluchu.',null,0]]},
 dzielny:{t:'Naprawdę?! Nikt mi tego nie mówił. Czasami się boję, kiedy przychodzi ciemność. Ale zapalam światło i jest dobrze. Mama Ursa mówi, że dzielność to strach plus lampa.',o:[['Mama Ursa ma rację.','latarnia',1],['Pokaż mi swoją latarnię.','latarnia',1]]},
 latarnia:{t:'Ona świeci na północ i pokazuje drogę wszystkim zabłąkanym. Dzięki niej Pustka nie może mnie znaleźć. Tak myślę. Wiesz, bohaterze, jak będziesz bardzo daleko i się zgubisz, spójrz na północ. Zawsze tam będę.',o:[['Spojrzę. Obiecuję.','obiecuje',2],['Dziękuję, mały strażniku.',null,1]]},
 obiecuje:{t:'Hurra! Mam przyjaciela, który łamie planety! Nikt mi nie uwierzy! Leć, leć, ja zostanę przy lampie.',o:[['Do zobaczenia, Polaris.',null,1]]}}}
};
