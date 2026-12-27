# Anatomi pratiği

**Aç ve kullan:** https://ksinan647.github.io/anatomi-pratigi/

Üç boyutlu maketlerle Latince anatomi adı çalışma sayfası. 15 model: döndür, yakınlaştır, bir yapıya dokun (**Öğren**), yıldızlı yapının adını yaz (**Sınav**), anlatımlı hareketi izle (**Film**). Açık ve koyu görünüm var.

> **Eğitim amaçlıdır; anatomi uzmanı denetiminden geçmedi.** Ders kitabının, atlasın ya da maketin yerine geçmez.

Kaynakta olmayan bazı yapılar kodla sade biçimde çizildi ("şematik"); eksikler her modelde "Kaynaklar ve eksikler" altında yazar.

## Açma
Derleme ve kurulum yok. Dosyaya çift tıklamak yetmez, klasörü bir web sunucusundan açın:

```bash
python3 -m http.server 8000
```

Sonra tarayıcıda `http://localhost:8000/`. GitHub Pages'te alt yolda da çalışır. WebGL2 gerekir.

## Sınama
```bash
npm test
```

## Kaynaklar ve lisans
3B veriler: BodyParts3D (DBCLS) ve HuBMAP İnsan Referans Atlası, CC BY 4.0. Grafik kitaplığı: three.js, MIT. Ayrıntı: [LISANSLAR.md](LISANSLAR.md). Bu depodaki özgün kod [MIT](LICENSE) lisanslıdır; MIT 3B verileri (`veri/`) kapsamaz, onlar CC BY 4.0 olarak kalır.

## Maket sınavına hazırlık

1. **Tam kapsam** düğmesini Öğren ekranında açın. Seçtiğiniz modelin ek yapılarını listede ve uzun film turunda inceleyin. Görüntüsü belirsiz yerler puanlı sınava eklenmez.
2. **Detay** düğmesiyle seçtiğiniz yapıya yaklaşın. Pankreasta ana kanalın, ampullanın ve büyük papillanın yerlerini sırayla karşılaştırın. Pankreas ve böbrekte bazı işaretler ek şematik katmanlar gösterir. **3B ayrıntı atlası** farklı bölgelerin 11 şematik kesitini ayrıca açar. Bu kesitler öğrenme amaçlıdır ve puanlı sınava girmez.
3. **Hoca** ekranında **Fotoğraf ekle** ile aynı maket serisinin özgün `Photo 1.jpg` – `Photo 20.jpg` dosyalarını seçin. İki tekrar 18 ayrı kareye indirgenir. **Bu kareyi sor** veya **Karma tur** ile yıldızlı hedeflerin Latince adını yazın. **Kendini değerlendir** ile yıldızlı ve yıldızsız tüm etiketleri fotoğraf üzerinde çalışın.
4. **Fotoğraf ve 3B karşılaştırma** için Hoca ekranında bir yapı seçin. Eşleşen hedefe 3B makette de odaklanabilirsiniz. Fotoğrafa yaklaşmak için + düğmesini kullanın. Yeri belirsiz etiketler yıldızlı soru olarak sorulmaz.
5. **Eksiklerim** altında fotoğraf ve 3B sorularında kaçırdığınız hedeflere geri dönün. İki ayrı günde doğru bildiğiniz yapı listeden çıkar.

### Fotoğraf gizliliği

Açık dağıtımda maket fotoğrafları yoktur. Hoca ekranında seçtiğiniz JPEG dosyaları sunucuya gönderilmez. Tarayıcı izin verirse aynı cihazda ve aynı site altında saklanır. **Yerel fotoğrafları kaldır** tarayıcıdaki kopyaları temizler. Kaynak dosyalar ve yanlış kayıtları korunur.

Eski fotoğraflı sınav havuzu ayrıca yapılandırılır. Bu özellik varsayılan olarak kapalıdır (`ayar.js` içindeki `FOTOGRAF`). Yalnızca paylaşma izniniz olan görselleri ve bunların `foto.json` dizinini `fotograf/` klasörüne yerleştirdikten sonra bu ayarı açın. Hoca ekranında yerel dosya seçmek için yapılandırma gerekmez.
