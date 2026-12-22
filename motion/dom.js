// Zapis tekstu do DOM tylko przy zmianie. Kazde przypisanie textContent tworzy nowy wezel tekstowy
// i wymusza przeliczenie stylu, a HUD pisze w kazdej klatce.
export function setText(el,s){if(el._txt!==s){el._txt=s;el.textContent=s}}
