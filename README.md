# Anatomi pratiği

**Aç ve kullan:** https://ksinan647.github.io/anatomi-pratigi/

Üç boyutlu maketlerle Latince anatomi adı çalışma sayfası. 11 model: döndür, yakınlaştır, bir yapıya dokun (**Öğren**), yıldızlı yapının adını yaz (**Sınav**), anlatımlı hareketi izle (**Film**). Açık ve koyu görünüm var.

> **Eğitim amaçlıdır; anatomi uzmanı denetiminden geçmedi.** Ders kitabının, atlasın ya da maketin yerine geçmez.

## Bilinen hata
Böbrek maketinin hilumunda v. renalis, a. renalis ve pelvis renalis sırası yanlış (pelvis renalis önde görünüyor). Doğrusu önden arkaya v. renalis, a. renalis, pelvis renalis. Sayfa bunu böbrek modelinin yanında yazar ve bu üç yapıyı sınavda sormaz.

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

## Fotoğraflı sorular
Depoda fotoğraf yoktur; destek kapalıdır (`ayar.js`, `FOTOGRAF`). Kullanma izni olan fotoğraflarınız varsa `fotograf/` klasörüne `foto.json` ve jpg dosyalarını koyup ayarı `true` yapın.
