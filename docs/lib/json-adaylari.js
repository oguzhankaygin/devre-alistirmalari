// Her konumdaki JSON değerinin sonunu sağdan sola hesapla. Böylece bir
// adayın bozuk içeriğini, onu kapsayan her nesne için tekrar taramayız.
export function jsonDegerSonlari(metin) {
  const uzunluk = metin.length;
  const bosluksuz = new Int32Array(uzunluk + 1);
  const rakamSonu = new Int32Array(uzunluk + 1);
  const dizgiSonu = new Int32Array(uzunluk + 1);
  const degerSonu = new Int32Array(uzunluk + 1);
  const nesneSonu = new Int32Array(uzunluk + 1);
  const diziSonu = new Int32Array(uzunluk + 1);
  bosluksuz[uzunluk] = rakamSonu[uzunluk] = uzunluk;
  const rakam = i => metin[i] >= '0' && metin[i] <= '9';

  function sayiSonu(i) {
    let son = metin[i] === '-' ? i + 1 : i;
    if (!rakam(son)) return 0;
    son = metin[son] === '0' ? son + 1 : rakamSonu[son];
    if (metin[son] === '.' && rakam(son + 1)) son = rakamSonu[son + 1];
    if (metin[son] === 'e' || metin[son] === 'E') {
      const us = metin[son + 1] === '+' || metin[son + 1] === '-' ? son + 2 : son + 1;
      if (rakam(us)) son = rakamSonu[us];
    }
    return son;
  }

  for (let i = uzunluk - 1; i >= 0; i--) {
    const harf = metin[i];
    bosluksuz[i] = ' \t\r\n'.includes(harf) ? bosluksuz[i + 1] : i;
    rakamSonu[i] = rakam(i) ? rakamSonu[i + 1] : i;
    const ilk = bosluksuz[i + 1];
    if (harf === '"') {
      dizgiSonu[i] = i + 1;
      degerSonu[i] = dizgiSonu[i + 1];
      const ikiNokta = bosluksuz[degerSonu[i]];
      if (degerSonu[i] && metin[ikiNokta] === ':') {
        const deger = degerSonu[bosluksuz[ikiNokta + 1]];
        const ayirac = bosluksuz[deger];
        if (deger && metin[ayirac] === '}') nesneSonu[i] = ayirac + 1;
        if (deger && metin[ayirac] === ',') nesneSonu[i] = nesneSonu[bosluksuz[ayirac + 1]];
      }
    } else if (harf === '\\') {
      const kacis = metin[i + 1];
      if (kacis && '"\\/bfnrt'.includes(kacis)) dizgiSonu[i] = dizgiSonu[i + 2];
      else if (kacis === 'u' && /^[0-9a-f]{4}$/iu.test(metin.slice(i + 2, i + 6))) {
        dizgiSonu[i] = dizgiSonu[i + 6];
      }
    } else if (harf >= ' ') dizgiSonu[i] = dizgiSonu[i + 1];

    if (harf === '{') degerSonu[i] = metin[ilk] === '}' ? ilk + 1 : nesneSonu[ilk];
    else if (harf === '[') degerSonu[i] = metin[ilk] === ']' ? ilk + 1 : diziSonu[ilk];
    else if (harf === '-' || rakam(i)) degerSonu[i] = sayiSonu(i);
    else if (harf === 't' && metin.startsWith('true', i)) degerSonu[i] = i + 4;
    else if (harf === 'f' && metin.startsWith('false', i)) degerSonu[i] = i + 5;
    else if (harf === 'n' && metin.startsWith('null', i)) degerSonu[i] = i + 4;

    const son = degerSonu[i];
    if (son) {
      const ayirac = bosluksuz[son];
      if (metin[ayirac] === ']') diziSonu[i] = ayirac + 1;
      if (metin[ayirac] === ',') diziSonu[i] = diziSonu[bosluksuz[ayirac + 1]];
    }
  }
  return {bosluksuz, degerSonu};
}
