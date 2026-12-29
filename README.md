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
3B veriler: BodyParts3D (DBCLS) ve HuBMAP İnsan Referans Atlası, CC BY 4.0. Grafik kitaplığı: three.js, MIT. Ayrıntı: [LISANSLAR.md](LISANSLAR.md). Bu depodaki özgün kod [MIT](LICENSE) lisanslıdır; CC BY 4.0 kapsamındaki 3B veriler kendi lisansını korur. Bunlara `veri/` klasöründeki modeller ve `pelvis-ekleri.js` ve `doku-ekleri.js` içine gömülü kaynak yüzeyler dahildir.

## İlk bakış

Sınav varsayılan olarak 15 makette belirgin dış hat, geniş yüzey veya ayırt edilebilir açıklık gösteren 85 hedeften seçer. İlk 10 soruda 10 farklı maket gelir. Bu bir çalışma seçkisidir. **Bütün modeller** ile tam havuzu, **Bu model** ile seçili maketin tüm sorularını açabilirsiniz. Hoca ekranındaki **İlk bakış** düğmesi de yüklü karelerdeki belirgin yıldızlardan en fazla 10 soru seçer.

## Maket sınavına hazırlık

1. **Tam kapsam** düğmesini Öğren ekranında açın. Seçtiğiniz modelde daha fazla yapıyı listeleyin. Film turu da kaynak modeldeki ek durakları kapsar. Görüntüsü belirsiz yerler puanlı sınava eklenmez.
2. **Detay** düğmesiyle seçtiğiniz yapıya yaklaşın. Pankreasta ana kanalın, ampullanın ve büyük papillanın yerlerini sırayla karşılaştırın. Böbrekte kesit görünümünü açıp papilla renalis ve foramina papillaria yapılarına yaklaşın. Ek parçaları ana maket üzerinde seçip döndürün. Sınavda yaklaşık modellenmiş hedeflerde şematik gösterim uyarısı çıkar.
3. **Hoca** ekranında **Fotoğraf ekle** ile aynı maket serisinin özgün `Photo 1.jpg` – `Photo 20.jpg` dosyalarını seçin. İki tekrar 18 ayrı kareye indirgenir. **Bu kareyi sor** veya **Karma tur** ile yıldızlı hedeflerin Latince adını yazın. **Kendini değerlendir** ile yıldızlı ve yıldızsız tüm etiketleri fotoğraf üzerinde çalışın.
4. **Fotoğraf ve 3B karşılaştırma** için Hoca ekranında bir yapı seçin. Eşleşen hedefe 3B makette de odaklanabilirsiniz. Fotoğrafa yaklaşmak için + düğmesini kullanın. Yeri belirsiz etiketler yıldızlı soru olarak sorulmaz.
5. **Eksiklerim** altında fotoğraf ve 3B sorularında kaçırdığınız hedeflere geri dönün. İki ayrı günde doğru bildiğiniz yapı listeden çıkar.

### Maketlerin üzerindeki ayrıntılar

**Öğren** ekranında pankreastaki iki papilla ağzı ve ampulla gibi ek parçaları ana maketin üzerinde seçip farklı açılardan inceleyin. Ek ağlar ilgili maket yüklenirken kaynak verilerden ve kodla oluşturulan şematik yüzeylerden üretilir. Fotoğraflar karşılaştırma amacıyla kullanılır. Film ve 323 eski soru kaynak modelin ağlarını kullanır. 11 maketteki 38 ek soruyla 3B havuz toplam 361 sorudur. Ek sorularda yıldızın bakış doğrultusunu kapatan katmanlar geçici olarak gizlenir.

Ek soruların konum ve cevapları `ek-sorular.js` dosyasındadır. Maket değişirse `npm test` ile ilk yüzeyin hâlâ hedefe ait olduğunu kontrol edin. Bu denetim anatomik doğruluğu onaylamaz. Medulla renalis tek bir piramit örneğiyle gösterildiği, tela pelvica işareti ek yüzeye denk gelmediği ve sulcus genitofemoralis için uyluk eksik olduğu için bu üç ek puanlanmaz.

Kemik pelvis maketindeki taban kasları için mevcut `perine.glb` kullanılır. Retroperiton maketinin iç ve dış iliak damarları BodyParts3D 4.0 verilerinden gelir. Kadın pelvisi maketindeki sağ ilium ve ischium dış yüzeyleri HuBMAP [VH_F_Pelvis v1.3](https://doi.org/10.48539/HBM853.VCFM.778) kaynağından alınmıştır. Bu yüzeylerin koordinatları maketle hizalanmış ve sınırlı hassasiyetle saklanmıştır. Atıflar ve lisans bağlantıları [Lisanslar](LISANSLAR.md) dosyasındadır.

### Fotoğraf gizliliği

Açık dağıtımda maket fotoğrafları yoktur. Hoca ekranında seçtiğiniz JPEG dosyaları sunucuya gönderilmez. Tarayıcı izin verirse aynı cihazda ve aynı site altında saklanır. **Yerel fotoğrafları kaldır** tarayıcıdaki kopyaları temizler. Kaynak dosyalar ve yanlış kayıtları korunur.

Eski fotoğraflı sınav havuzu ayrıca yapılandırılır. Bu özellik varsayılan olarak kapalıdır (`ayar.js` içindeki `FOTOGRAF`). Yalnızca paylaşma izniniz olan görselleri ve bunların `foto.json` dizinini `fotograf/` klasörüne yerleştirdikten sonra bu ayarı açın. Hoca ekranında yerel dosya seçmek için yapılandırma gerekmez.
