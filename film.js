// film.js: Film kipi. Üç bölüm:
//   1. tarifler ve zaman çizgisi (saf: planKur, durumAl; three ve DOM yok, node ile sınanır)
//   2. organ hareketi ve ışıklı izler (canliHazirla, canliUygula; Öğren'deki "Canlı" düğmesi de bunu kullanır)
//   3. oynatıcı (filmKur): kamera, açılma, yazılar, denetimler, MP4
import * as C from './canli.js';
import { filmDuraklari } from './kapsam.js';
import { KAYIT, tema } from './tema.js';

// ---------- 1. tarifler ----------
// Duraklar anatomik sırada [id, tanıma ipucu]. İpuçları kısa tanıma cümleleridir.
// Modelde olmayan id atlanır ve plan.atlanan'a yazılır.
export const TARIFLER = {
  kalp: { latince: 'cor', canli: 'Kalp dakikada 72 kez atar: önce kulakçıklar, ardından karıncıklar kasılır; kapaklar kanı tek yönde tutar.', duraklar: [
    ['v-cava-superior', 'Baş, boyun ve kolların kanını sağ kulakçığa indiren üst toplardamar.'],
    ['atrium-dextrum', 'Kalbin sağ kenarını yapan, ana toplardamarların döküldüğü boşluk.'],
    ['valva-atrioventricularis-dextra', 'Sağ kulakçıkla sağ karıncık arasındaki üç parçalı kapak.'],
    ['ventriculus-dexter', 'Keskin kenarı yapan ve kanı akciğere yollayan karıncık.'],
    ['valva-trunci-pulmonalis', 'Akciğer atardamarının ağzındaki üç yarım ay kapakçık.'],
    ['truncus-pulmonalis', 'Sağ karıncıktan çıkıp oksijeni az kanı akciğere götüren gövde.'],
    ['vv-pulmonales', 'Akciğerden temizlenmiş kanı sol kulakçığa getiren dört toplardamar.'],
    ['atrium-sinistrum', 'Kalbin üst kenarını yapan, akciğer toplardamarlarının açıldığı boşluk.'],
    ['valva-atrioventricularis-sinistra', 'Sol taraftaki iki parçalı kapak: mitral.'],
    ['ventriculus-sinister', 'Kas duvarı en kalın boşluk; kanı bütün vücuda basar.'],
    ['septum-interventriculare', 'İki karıncığı birbirinden ayıran duvar.'],
    ['valva-aortae', 'Aortanın çıkışında kanın geri dönmesini önleyen kapak.'],
    ['arcus-aortae', 'Sol karıncıktan çıkan büyük atardamarın kıvrıldığı yay.'],
    ['a-coronaria-dextra', 'Aortun başından doğup sağa doğru olukta ilerleyen kalp atardamarı.'],
    ['sinus-coronarius', 'Kalbin kendi toplardamar kanını sağ kulakçığa döken geniş damar.'],
    ['apex-cordis', 'Sola, öne ve aşağı bakan sivri uç.'],
  ] },
  bobrek: { latince: 'ren', canli: 'Kan atardamardan korteksteki süzgeçlere gelir; idrar piramit ucundan kalikslere, pelvise, oradan üretere damlar.', duraklar: [
    ['capsula-fibrosa', 'Böbrek dokusunu doğrudan saran ince, sağlam örtü.'],
    ['a-renalis', 'Hilusta venin arkasında, pelvisin önünde yer alır.'],
    ['cortex-renalis', 'Dışta kalan açık kırmızı kuşak; süzme burada başlar.'],
    ['columnae-renales', 'İki piramidin arasına giren korteks uzantıları.'],
    ['pyramis-renalis', 'Tabanı dışa, tepesi içe bakan koyu koniler.'],
    ['medulla-renalis', 'Korteksin kuşattığı iç bölüm; toplayıcı kanallar buradadır.'],
    ['papilla-renalis', 'Piramidin kalikse uzanan tepesi.'],
    ['foramina-papillaria', 'Papillanın ucundaki küçük delikler.'],
    ['calix-renalis-minor', 'Papillayı huni gibi saran küçük çanak.'],
    ['calix-renalis-major', 'Birkaç küçük çanağın birleşmesiyle oluşan büyük çanak.'],
    ['pelvis-renalis', 'Büyük çanakların toplandığı huni; aşağıda üretere geçer.'],
    ['ureter', 'İdrarı mesaneye taşıyan uzun boru.'],
    ['v-renalis', 'Hilusun en önündeki damar kanı böbrekten uzaklaştırır.'],
    ['sinus-renalis', 'Kalikslerin, pelvisin ve damarların yerleştiği iç boşluk.'],
  ] },
  kemikpelvis: { latince: 'pelvis', canli: 'Gövdenin ağırlığı sağrı kemiğinden kalça kemiklerine, oradan bacaklara aktarılır.', duraklar: [
    ['ala-ossis-ilii', 'Kanadın içindeki geniş çukur büyük pelvise bakar.'],
    ['crista-iliaca', 'Kanadın üst kenarını önden arkaya izle.'],
    ['os-ilium', 'Üstteki kemiğin gövdesi eklem çukuruna katılır.'],
    ['acetabulum', 'Üç rengin buluştuğu çukura uyluk kemiğinin başı oturur.'],
    ['os-ischii', 'Kalça kemiğinin arka ve alt bölümüdür.'],
    ['foramen-obturatum', 'Eklem çukurunun ön ve alt tarafındaki büyük açıklık.'],
    ['os-pubis', 'Önde orta hatta uzanan kemik.'],
    ['symphysis-pubica', 'İki çatı kemiği burada kıkırdakla birleşir.'],
    ['arcus-pubis', 'Öndeki birleşmenin altında iki yana açılan yay.'],
    ['os-sacrum', 'İki kalça kemiği arasında aşağıya doğru daralır.'],
    ['foramina-sacralia-anteriora', 'Sağrı kemiğinin pelvise bakan yüzündeki delikler.'],
    ['art-sacroiliaca', 'Sağrı kemiğiyle ilium arasındaki az hareketli eklem.'],
    ['vertebra-l5', 'Sağrı kemiğinin üzerinde son bel omuru yer alır.'],
    ['discus-l5-s1', 'Son bel omuru ile sağrı kemiği arasındaki kıkırdak disk.'],
    ['linea-terminalis', 'Bu hat büyük pelvis ile küçük pelvisi ayırır.'],
  ] },
  retroperiton: { latince: 'retroperitoneum', canli: 'Kan karın aortunda aşağı, alt ana toplardamarda kalbe doğru yukarı ilerler.', duraklar: [
    ['ren-dexter', 'Hastanın sağındaki böbrek, önden bakınca solda ve biraz daha aşağıda.'],
    ['ren-sinister', 'Sol böbreğin üst ucu sağdakinden daha yukarıda.'],
    ['glandula-suprarenalis', 'Böbreğin üst ucuna komşu sarı bez.'],
    ['aorta-abdominalis', 'Omurganın önünden aşağı inen ana atardamar.'],
    ['truncus-coeliacus', 'Aortun önünden çıkan kısa gövde.'],
    ['a-mesenterica-superior', 'Çölyak gövdenin altından çıkar ve sol böbrek veninin önüne geçer.'],
    ['a-renalis', 'Sağdaki dal alt ana toplardamarın arkasından geçer.'],
    ['v-renalis', 'Sol böbrekten dönen kan aortun önünden geçer.'],
    ['pelvis-renalis', 'Hilusta damarların arkasındaki huni üretere daralır.'],
    ['ureter', 'İdrarı böbrek pelvisinden aşağı taşır.'],
    ['bifurcatio-aortae', 'Aortun dördüncü bel omuru düzeyinde ikiye ayrıldığı yer.'],
    ['a-iliaca-communis', 'Aorttan ayrılıp aşağı ve dışa yönelen iki daldan biri.'],
    ['v-iliaca-communis', 'İki yandan gelen venler beşinci bel omuru düzeyinde birleşir.'],
    ['v-cava-inferior', 'Aortun hastaya göre sağında yükselen büyük toplardamar.'],
  ] },
  akciger: { latince: 'pulmones', canli: 'Soluk alırken diyafram iner, göğüs genişler ve hava bronşlara dolar; verişte yükselir. Dakikada yaklaşık 15 soluk.', duraklar: [
    ['trachea', 'Gırtlaktan aşağı inen, halkalı soluk borusu.'],
    ['bronchus-principalis-dexter', 'Soluk borusunun sağ akciğere giden kolu.'],
    ['bronchus-principalis-sinister', 'Soluk borusunun sol akciğere giden kolu.'],
    ['lobus-superior-dexter', 'Sağ akciğerin üç parçasından en üstteki.'],
    ['lobus-medius-dexter', 'Yalnız sağda bulunan orta parça.'],
    ['lobus-inferior-dexter', 'Sağda diyaframa oturan alt parça.'],
    ['fissura-horizontalis', 'Sağda üst ve orta lobu ayıran yatay yarık.'],
    ['lobus-superior-sinister', 'İki loblu sol akciğerin üst parçası.'],
    ['incisura-cardiaca', 'Sol akciğerin ön kenarında kalbe yer açan çentik.'],
    ['lobus-inferior-sinister', 'Sol akciğerin alt parçası.'],
    ['hilum-pulmonis', 'Bronş ve damarların akciğere girip çıktığı kapı.'],
    ['apex-pulmonis', 'Akciğerin boyna doğru uzanan tepesi.'],
    ['diaphragma', 'Göğsü karından ayıran kubbe; solunumun ana kası.'],
    ['cor', 'İki akciğerin arasında, orta hattın soluna yatık organ.'],
    ['v-cava-superior', 'Sağ kalbe yukarıdan giren büyük toplardamar.'],
    ['arcus-aortae', 'Büyük atardamarın kalbin üstünde yaptığı yay.'],
  ] },
  bas: { latince: 'caput et collum', canli: 'Mavi iz havanın, turuncu iz lokmanın yolu. Yutarken yumuşak damak yükselir, epiglot gırtlağın girişini örter.', duraklar: [
    ['nasus', 'Havanın girdiği burun.'],
    ['concha-nasalis-inferior', 'Burnun yan duvarındaki üç kıvrımdan en alttaki.'],
    ['concha-nasalis-superior', 'En üstteki kıvrım; koku alanı bu konkayı da içerir.'],
    ['choana', 'Burun boşluğunun arkadan yutağa açıldığı delik.'],
    ['pars-nasalis-pharyngis', 'Yutağın burun arkasında kalan üst katı.'],
    ['palatum-molle', 'Sert damağın arkasında sarkan, kas ve zardan perde.'],
    ['lingua', 'Ağız boşluğunu dolduran çizgili kas organı.'],
    ['m-genioglossus', 'Çeneden dile yelpaze gibi açılır; dilin geriye kaçmasını önler.'],
    ['cartilago-epiglottica', 'Gırtlağın girişinde duran yaprak biçimli kıkırdak.'],
    ['pars-laryngea-pharyngis', 'Yutağın gırtlak arkasındaki alt katı.'],
    ['trachea', 'Gırtlağın altında devam eden soluk borusu.'],
    ['oesophagus', 'Lokmayı mideye götüren, soluk borusunun arkasındaki boru.'],
    ['hypophysis', 'Sphenoid kemikteki çukurda oturan küçük bez.'],
    ['corpus-callosum', 'İki beyin yarım küresini bağlayan kavisli ak köprü.'],
    ['cerebellum', 'Arkada ve altta, ince yapraklı kesit veren beyincik.'],
    ['medulla-oblongata', 'Ponsun altında omuriliğe geçen soğan biçimli sap.'],
  ] },
  girtlak: { latince: 'larynx', canli: 'Solukta ses telleri açık, seste kapalı ve titreşimli; yutarken gırtlak yükselir, epiglot girişi kapatır.', duraklar: [
    ['os-hyoideum', 'Başka kemikle eklem yapmayan, U biçimli kemik.'],
    ['membrana-thyrohyoidea', 'Dil kemiği ile kalkan kıkırdak arasında gerili zar.'],
    ['cartilago-thyroidea', 'Gırtlağın en büyük kıkırdağı; iki yaprağı önde birleşir.'],
    ['prominentia-laryngea', 'Kalkan kıkırdağın öndeki çıkıntısı: adem elması.'],
    ['cartilago-cricoidea', 'Tam halka yapan, arkası yüksek alt kıkırdak.'],
    ['trachea', 'Halka kıkırdağın altında başlayan soluk borusu.'],
    ['cartilago-epiglottica', 'Yaprak biçimli; alt ucu sapla kalkan kıkırdağa bağlanır.'],
    ['cartilago-arytenoidea', 'Halka kıkırdağın arka üstüne oturan çift, piramit biçimli kıkırdak.'],
    ['cartilago-corniculata', 'Piramit kıkırdağın tepesindeki küçük koni.'],
    ['m-cricoarytenoideus-posterior', 'Ses aralığını açan arka kas.'],
    ['lig-vocale', 'Ses telinin içindeki gergin bağ.'],
    ['plica-vocalis', 'Titreşince ses çıkaran gerçek ses kıvrımı.'],
    ['vestibulum-laryngis', 'Gırtlak girişiyle yalancı ses kıvrımı arasındaki üst boşluk.'],
    ['cavitas-infraglottica', 'Ses kıvrımlarının altında kalan boşluk.'],
  ] },
  mide: { latince: 'gaster', canli: 'Mide doldukça iç yüzündeki kıvrımlar yassılaşır.', duraklar: [
    ['cardia', 'Yemek borusunun mideye açıldığı yeri çevreler.'],
    ['fundus-gastricus', 'Girişteki çentiğin üstünde kalan kubbe.'],
    ['corpus-gastricum', 'Kubbenin altındaki geniş gövde.'],
    ['curvatura-major', 'Hastanın soluna doğru yay çizen uzun kenar.'],
    ['curvatura-minor', 'Hastanın sağındaki kısa, içbükey kenar.'],
    ['pars-pylorica', 'Geniş başlayıp çıkışa doğru daralır.'],
    ['plicae-gastricae', 'Boş midede belirginleşen mukoza katlantıları.'],
    ['pylorus', 'Buradaki kas halkası onikiparmak bağırsağına geçişi düzenler.'],
  ] },
  karaciger: { latince: 'hepar', canli: 'Kapı toplardamarı ve karaciğer atardamarı kan getirir. Safra ise kanallarla onikiparmak bağırsağına ulaşır.', duraklar: [
    ['lobus-hepatis-dexter', 'Önden bakınca senin solunda kalan büyük lob.'],
    ['lig-falciforme-hepatis', 'Ön yüzde sağ ve sol lobun sınırını gösteren kıvrım.'],
    ['lobus-hepatis-sinister', 'Orak bağın hastanın solunda kalan tarafında incelir.'],
    ['v-cava-inferior', 'Sağ oluğun arka bölümündeki geniş toplardamar.'],
    ['lobus-caudatus', 'Kapının arkasında, ana toplardamar ile venöz bağ arasında.'],
    ['lig-teres-hepatis', 'Orak bağın serbest kenarından alt yüzdeki yarığa uzanır.'],
    ['lobus-quadratus', 'Yuvarlak bağ ile safra kesesi arasında, kapının önünde.'],
    ['porta-hepatis', 'İki küçük lob arasındaki enine yarık.'],
    ['v-portae-hepatis', 'Arkadan gelir ve kapıda iki dala ayrılır.'],
    ['a-hepatica-propria', 'Kapı toplardamarının önünde, hastanın solundaki kırmızı damar.'],
    ['ductus-hepaticus-communis', 'Sağ ve sol karaciğer kanalları burada birleşir.'],
    ['vesica-biliaris', 'Safrayı depolayan armut biçimli kese.'],
    ['ductus-cysticus', 'Kesenin boynunu ortak karaciğer kanalına bağlar.'],
    ['ductus-choledochus', 'Birleşimden aşağı inerek onikiparmak bağırsağına ulaşır.'],
  ] },
  pankreas: { latince: 'pancreas et duodenum', canli: 'Yeşil iz safra, sarı iz pankreas salgısı; ikisi büyük papilladan onikiparmak bağırsağına akar.', duraklar: [
    ['splen', 'Pankreas kuyruğunun ucundaki koyu organ.'],
    ['cauda-pancreatis', 'Sola, dalağa doğru incelen uç.'],
    ['corpus-pancreatis', 'Orta hattı geçen en büyük bölüm.'],
    ['collum-pancreatis', 'Baş ile gövde arasındaki dar parça.'],
    ['caput-pancreatis', 'Onikiparmak kavsinin içine oturan baş.'],
    ['ductus-pancreaticus', 'Kuyruktan başa uzanan ana salgı kanalı.'],
    ['ductus-pancreaticus-accessorius', 'Her zaman bulunmayan, küçük papillaya açılan ek kanal.'],
    ['ductus-hepaticus-communis', 'Karaciğerden gelen iki kanalın birleşmiş hali.'],
    ['vesica-biliaris', 'Safrayı biriktirip koyulaştıran armut biçimli kese.'],
    ['ductus-cysticus', 'Keseyi ana safra yoluna bağlayan kanal.'],
    ['ductus-choledochus', 'Karaciğer ve kese kanallarının birleşmesiyle aşağı inen kanal.'],
    ['ampulla-hepatopancreatica', 'Safra ve pankreas kanallarının birleştiği genişleme.'],
    ['papilla-duodeni-major', 'İnen parçanın duvarında iki salgının açıldığı kabartı.'],
    ['pars-descendens-duodeni', 'Onikiparmağın aşağı inen ikinci bölümü.'],
    ['flexura-duodenojejunalis', 'Onikiparmağın boş bağırsağa döndüğü keskin kıvrım.'],
  ] },
  kadinpelvis: { latince: 'pelvis feminina', canli: 'İz yumurtanın yolunu gösterir: yumurtalıktan tüp ile rahim boşluğuna. Bu sırada mesane yavaşça dolar.', duraklar: [
    ['ovarium', 'Badem büyüklüğünde yumurtalık.'],
    ['lig-ovarii-proprium', 'Yumurtalığı rahmin üst köşesine bağlayan bağ.'],
    ['tuba-uterina', 'Yumurtayı rahme taşıyan yaklaşık 10 santimlik boru.'],
    ['fundus-uteri', 'Uterusun tubaların üstünde kalan üst bölümü.'],
    ['corpus-uteri', 'Armut biçimli organın ana gövdesi.'],
    ['isthmus-uteri', 'Gövde ile boyun arasındaki dar geçiş.'],
    ['cervix-uteri', 'Rahmin vajinaya uzanan boyun bölümü.'],
    ['ostium-uteri', 'Rahim boynunun vajinaya açılan ağzı.'],
    ['vagina', 'Rahim boynunu alttan kavrayan kas ve zar borusu.'],
    ['excavatio-vesicouterina', 'Mesane ile rahim arasındaki periton çukuru.'],
    ['excavatio-rectouterina', 'Rahim ile kalın bağırsağın son bölümü arasındaki derin çukur.'],
    ['vesica-urinaria', 'İdrarı biriktiren, kasık kemiğinin arkasındaki kese.'],
    ['urethra-feminina', 'Mesaneden dışarı giden kısa yol.'],
    ['rectum', 'Kuyruk sokumunun önünden inen son bağırsak bölümü.'],
    ['symphysis-pubica', 'İki kasık kemiğinin ortadaki kıkırdaklı eklemi.'],
  ] },
  erkekpelvis: { latince: 'pelvis masculina', canli: 'Işıklı iz sperm yolunu şema olarak gösterir: testis, epididim, kanal, prostat, idrar yolu. Mesane yavaşça dolar.', duraklar: [
    ['testis', 'Oval, yanlardan basık üreme bezi.'],
    ['epididymis', 'Testisin arka kenarına tutunan, olgunlaşma ve depo kanalı.'],
    ['funiculus-spermaticus', 'Kanal, damar ve kılıfların birlikte yaptığı kordon.'],
    ['ductus-deferens', 'Epididimden pelvise tırmanan sert duvarlı kanal.'],
    ['vesicula-seminalis', 'Mesanenin arkasındaki kıvrımlı bez.'],
    ['prostata', 'Mesanenin hemen altında idrar yolunu saran bez.'],
    ['pars-prostatica-urethrae', 'İdrar yolunun prostat içinden geçen parçası.'],
    ['urethra', 'İdrar ve meninin ortak çıkış yolu.'],
    ['corpus-spongiosum-penis', 'İçinden idrar yolu geçen süngerimsi cisim.'],
    ['corpus-cavernosum-penis', 'Üstte çift duran mağaramsı cisim.'],
    ['glans-penis', 'Süngerimsi cismin genişleyen uç bölümü.'],
    ['vesica-urinaria', 'İdrarı biriktiren kas kese.'],
    ['excavatio-rectovesicalis', 'Mesane ile rektum arasındaki periton çukuru.'],
    ['rectum', 'Arkada inen son bağırsak bölümü.'],
    ['os-pubis', 'Mesanenin önündeki kasık kemiği.'],
  ] },
  perine: { latince: 'diaphragma pelvis et perineum', canli: 'Levator ani kasılınca pelvis tabanı yükselir, anüs çevresindeki halka daralır.', duraklar: [
    ['arcus-pubicus', 'İki kasık kemiğinin altta yaptığı kemer.'],
    ['tuber-ischiadicum', 'Otururken yüklenen kemik çıkıntı.'],
    ['os-sacrum', 'Pelvisin arka duvarını yapan üçgen kemik.'],
    ['os-coccygis', 'Kuyruk sokumu; taban kaslarının arkadaki tutunma yeri.'],
    ['m-pubococcygeus', 'Kasık kemiğinden anal kanalın iki yanından geriye uzanır.'],
    ['m-puborectalis', 'Anal kanalı öne çeken askı.'],
    ['m-iliococcygeus', 'Spina ischiadica yanından kuyruk sokumuna giden ince bölüm.'],
    ['m-coccygeus', 'Levator ani arkasında, çıkışı kapatan üçgen kas.'],
    ['m-ischiocavernosus', 'Kemik kenarı boyunca uzanan yan perine kası.'],
    ['m-bulbospongiosus', 'Ortada, perine merkezinden öne uzanan kas.'],
    ['m-transversus-perinei-superficialis', 'Oturak kemiğinden perine merkezine enine gelen ince kas.'],
    ['m-transversus-perinei-profundus', 'Ürogenital tabanı yapan derin enine kas.'],
    ['centrum-tendineum-perinei', 'Perine kaslarının buluştuğu sıkı bağ dokusu düğümü.'],
    ['m-sphincter-ani-externus', 'Anal kanalı her yandan saran istemli halka.'],
    ['anus', 'Sindirim kanalının dışa açıldığı nokta.'],
  ] },
  govdekas: { latince: 'musculi trunci', canli: 'Kaslar sırayla kasılır; ışık lif yönünde yürür.', duraklar: [
    ['m-pectoralis-major', 'Göğsün ön üstünü örten kalın, üçgen kas.'],
    ['m-pectoralis-minor', 'Büyük göğüs kasının altında, kürek kemiğine uzanan küçük kas.'],
    ['m-serratus-anterior', 'Kaburgalardan testere dişleri gibi başlar.'],
    ['m-rectus-abdominis', 'Orta hattın iki yanında dikine inen karın kası.'],
    ['linea-alba', 'Göğüs kemiğinden kasığa inen beyaz orta çizgi.'],
    ['umbilicus', 'Beyaz çizgi üzerindeki göbek.'],
    ['m-obliquus-externus', 'En yüzeydeki yan karın kası; lifleri aşağı ve içe iner.'],
    ['m-obliquus-internus', 'Dış eğik kasın altında; lifleri yukarı ve öne-içe uzanır.'],
    ['m-transversus-abdominis', 'En derindeki karın kası; lifleri yataydır.'],
    ['mm-intercostales-externi', 'Kaburga aralarının dış katı.'],
    ['mm-intercostales-interni', 'Dış katın altındaki, lifleri ona çapraz kat.'],
    ['diaphragma', 'Göğüs ile karın arasındaki kubbe.'],
    ['m-iliacus', 'Kalça kemiğinin iç çukurunu dolduran kas.'],
    ['m-quadratus-lumborum', 'Karın arka duvarındaki dikdörtgen kas.'],
    ['m-erector-spinae', 'Omurganın iki yanındaki oluğu dolduran uzun sırt kası.'],
    ['m-trapezius', 'Sırtın en yüzeydeki geniş kası.'],
  ] },
  kafatabani: { latince: 'basis cranii', canli: null, duraklar: [
    ['os-frontale', 'Alnı ve göz çukurunun tavanını yapan kemik.'],
    ['os-ethmoidale', 'Burun boşluğu ile kafa boşluğu arasındaki ince kemik.'],
    ['crista-galli', 'Ön çukurun ortasında yukarı uzanan ibik.'],
    ['lamina-cribrosa', 'Koku sinirlerinin geçtiği delikli levha.'],
    ['os-sphenoidale', 'Kanat açmış kuşa benzeyen orta kemik.'],
    ['canalis-opticus', 'Görme sinirinin geçtiği kanal.'],
    ['fossa-hypophysialis', 'Hipofizin oturduğu eyer çukuru.'],
    ['foramen-ovale', 'Büyük kanattaki oval delik.'],
    ['os-temporale', 'İşitme ve denge organını barındıran yan kemik.'],
    ['processus-styloideus', 'Aşağı uzanan ince, sivri çıkıntı.'],
    ['processus-mastoideus', 'Kulağın arkasında ele gelen kaba çıkıntı.'],
    ['os-occipitale', 'Arka çukuru yapan, büyük deliği taşıyan kemik.'],
    ['clivus', 'Büyük deliğin önünde yukarı çıkan eğimli yüzey.'],
    ['foramen-magnum', 'Omuriliğin geçtiği büyük delik.'],
    ['condylus-occipitalis', 'Büyük deliğin yanında ilk boyun omuruyla eklem yapan kabartı.'],
    ['os-zygomaticum', 'Elmacık çıkıntısını yapan kemik.'],
  ] },
};

const derece = Math.PI / 180;
const aciYap = (v) => { const [x, y, z] = v, u = Math.hypot(x, y, z) || 1; return { az: Math.atan2(x, z), el: Math.asin(y / u) }; };
const aciFarki = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const sinirla = (x, a, b) => Math.min(b, Math.max(a, x));

/** Filmin ana görünüşü: sorulan yapıların çoğunun yıldızı hangi görünüşteyse o. */
export function anaGorunus(veri) {
  const g = veri.gorunumler ?? ['kesit'];
  if (g.length < 2) return g[0];
  const tarif = new Set((TARIFLER[veri.model]?.duraklar ?? []).map(([id]) => id));
  const oy = veri.yapilar.filter((y) => tarif.has(y.id)).map((y) => y.yildiz?.gorunum);
  return oy.filter((x) => x === 'butun').length > oy.filter((x) => x === 'kesit').length ? 'butun' : 'kesit';
}
// gövdede soyulma sırası: 0 en yüzeydeki kat
export const KATMAN = { 'm-pectoralis-major': 0, 'm-obliquus-externus': 0, 'aponeurosis-m-obliqui-externi': 0, 'vagina-m-recti-abdominis': 0, 'm-latissimus-dorsi': 0,
  'm-rectus-abdominis': 1, 'm-pyramidalis': 1, 'intersectiones-tendineae': 1, 'linea-semilunaris': 1, 'm-pectoralis-minor': 1, 'm-serratus-anterior': 1,
  'm-obliquus-internus': 2, 'mm-intercostales-externi': 2, 'm-transversus-abdominis': 3, 'mm-intercostales-interni': 3 };
/** Açılma 0..1 iken k. katın soyulma payı. */
export const katSoyulma = (acil, k) => C.kirp(acil * 4.6 - k);

/** Sürekli hızlı (C1) ve taşmayan ara değer: tekdüze Hermite; uç ve tepe noktalarda eğim sıfır. */
export function egri(anahtar, ad, T) {
  let i = 0;
  while (i < anahtar.length - 2 && T >= anahtar[i + 1].an) i++;
  const egim = (j) => {
    if (j <= 0 || j >= anahtar.length - 1) return 0;
    const a = (anahtar[j][ad] - anahtar[j - 1][ad]) / (anahtar[j].an - anahtar[j - 1].an), b = (anahtar[j + 1][ad] - anahtar[j][ad]) / (anahtar[j + 1].an - anahtar[j].an);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const A = anahtar[i], B = anahtar[i + 1], h = B.an - A.an, u = C.kirp((T - A.an) / h), u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * A[ad] + (u3 - 2 * u2 + u) * h * egim(i) + (-2 * u3 + 3 * u2) * B[ad] + (u3 - u2) * h * egim(i + 1);
}
export const EN_AZ = 1.4;               // duraktaki en az yakınlık
export const DALIS = 2.2;              // yapıya girişte yakınlık (bütün görünüşe göre)

/** Filmin güvenli alanı (piksel): durak yapısı burada kalır; maket taşabilir. */
export function filmAlani(W, H, { kayit = false, bolum = false } = {}) {
  const genis = kayit || W / H > 1.2;
  if (genis) {
    const sutun = Math.round(W * 0.32), kontrol = kayit ? 0 : 68;
    return { genis, sutun, kontrol, x0: sutun, x1: W - (bolum ? 300 : 12), y0: 12, y1: H - kontrol - 8 };
  }
  const kontrol = 108, bant = 172;
  return { genis, sutun: W, kontrol, x0: 6, x1: W - 6, y0: 6, y1: H - kontrol - bant - (bolum ? Math.round(H * 0.3) : 0) };
}

/**
 * Sahne ölçüsü (saf; node'da GLB köşeleriyle sınanır). noktalar: Map(id -> [[x,y,z]...]), acikNoktalar: açılmış hâlin köşeleri.
 * Dönen: merkez, uzak (1x: bütün maket güvenli alana sığar), r, durak başına hedef ve yakınlık.
 */
export function filmOlcusu(plan, harita, noktalar, acikNoktalar, W, H, alan, fov = 30) {
  const tumu = [...noktalar.values()].flat();
  const uc = (liste, k) => liste.reduce((m, p) => [Math.min(m[0], p[k]), Math.max(m[1], p[k])], [Infinity, -Infinity]);
  const kutuOrtasi = (liste) => [0, 1, 2].map((k) => { const [a, b] = uc(liste, k); return (a + b) / 2; });
  const merkez = kutuOrtasi(tumu);
  const ty = Math.tan((fov * derece) / 2);
  const tyG = (ty * (alan.y1 - alan.y0)) / H, txG = (ty * (alan.x1 - alan.x0)) / H;
  const eksen = (az, el) => {
    const z = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], x = [Math.cos(az), 0, -Math.sin(az)];
    return { z, x, y: [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]] };
  };
  const izdusum = (a, p, h) => (p[0] - h[0]) * a[0] + (p[1] - h[1]) * a[1] + (p[2] - h[2]) * a[2];
  const sigdir = (liste, az, el) => {
    const e = eksen(az, el);
    let u = 1;
    for (const p of liste) { const d = izdusum(e.z, p, merkez); u = Math.max(u, d + Math.abs(izdusum(e.x, p, merkez)) / txG, d + Math.abs(izdusum(e.y, p, merkez)) / tyG); }
    return u;
  };
  let r = 0;
  for (const p of tumu) r = Math.max(r, Math.hypot(p[0] - merkez[0], p[1] - merkez[1], p[2] - merkez[2]));
  const { def } = plan;
  let uzak = 0, acikUzak = 0;
  for (const a of [-30, -10, 0, 20]) uzak = Math.max(uzak, sigdir(tumu, def.az + a * derece, def.el));
  for (const a of [-20, 0, 14]) acikUzak = Math.max(acikUzak, sigdir(acikNoktalar, def.az + a * derece, def.el));
  uzak = Math.max(uzak * 1.04, r * 2.4);       // hedef maketin yüzeyine kaysa da kamera dış kürenin dışında kalır
  const hedef = {}, zoom = {}, tasan = new Set(), kaydir = {};
  const cy = (alan.y0 + alan.y1) / 2;
  for (const d of plan.duraklar) {
    const y = harita.get(d.id), yildiz = y.yildiz.nokta, noktaMi = y.tur === 'nokta';
    const kendi = noktaMi ? [0, 1, 2].flatMap((k) => [-1, 1].map((s) => yildiz.map((v, i) => v + (i === k ? s * r * 0.07 : 0)))) : noktalar.get(d.id);
    const orta = kutuOrtasi(kendi);
    const boy = Math.hypot(...[0, 1, 2].map((k) => { const [a, b] = uc(kendi, k); return b - a; }));
    const kucuk = noktaMi || boy < r * 0.3;                 // küçük yapı: komşuları da görünsün
    const olc = (h) => {
      let sigan = 99, dikey = 0;
      for (const az of [d.az - 4 * derece, d.az, d.az + 4 * derece]) {
        const e = eksen(az, d.el);
        let y0 = Infinity, y1 = -Infinity;
        for (const p of kendi) {
          const derin = uzak - izdusum(e.z, p, h), px = izdusum(e.x, p, h), py = izdusum(e.y, p, h);
          sigan = Math.min(sigan, (0.95 * derin * txG) / Math.max(1e-6, Math.abs(px)), (0.95 * derin * tyG) / Math.max(1e-6, Math.abs(py)));
          const ekran = py / (derin * ty); y0 = Math.min(y0, ekran); y1 = Math.max(y1, ekran);
        }
        dikey = Math.max(dikey, (y1 - y0) / 2);             // 1x'te kadraj yüksekliğine oranı
      }
      return { sigan: sigan / 1.05, dikey };                // 1,05: duraktaki yavaş ilerleme payı
    };
    let h = [0, 1, 2].map((k) => (yildiz[k] + orta[k]) / 2);
    let o = olc(h);
    if (o.sigan < 1.2) { h = orta; o = olc(h); }            // büyük yapı: kendi ortasına bak
    let z = sinirla(Math.min(0.46 / Math.max(1e-6, o.dikey), o.sigan, noktaMi ? 2.4 : kucuk ? 3 : 4), 1, 4);
    if (z < EN_AZ) {                                        // iri yapı: tamamı sığmasa da yıldızına doğru yaklaş
      z = EN_AZ; tasan.add(d.id);
      h = [0, 1, 2].map((k) => yildiz[k] * 0.8 + orta[k] * 0.2);
    }
    hedef[d.id] = h; zoom[d.id] = z;
    // dar ekran: maketin görünen parçası alanın bir ucunda boşluk bırakıyorsa kadraj kaydırılır (yıldız alanda kalır)
    kaydir[d.id] = 0;
    if (!alan.genis) {
      const e = eksen(d.az, d.el);
      const ekranY = (p) => cy - ((izdusum(e.y, p, h) * z) / ((uzak - izdusum(e.z, p, h)) * ty)) * (H / 2);
      let ust = Infinity, alt = -Infinity;
      for (const p of tumu) { const v = ekranY(p); if (v < ust) ust = v; if (v > alt) alt = v; }
      let s = 0;
      if (alt - ust < alan.y1 - alan.y0) s = cy - (ust + alt) / 2;
      else if (alt < alan.y1) s = alan.y1 - alt;
      else if (ust > alan.y0) s = alan.y0 - ust;
      // kalması gereken (yapının tamamı ya da iri yapıda yıldız) alandan çıkmayacak kadar kaydır
      const kalan = (tasan.has(d.id) || noktaMi ? [yildiz] : kendi).map(ekranY);
      const enUst = kalan.reduce((a, b) => Math.min(a, b), Infinity), enAlt = kalan.reduce((a, b) => Math.max(a, b), -Infinity);
      const pay = 0.05 * (alan.y1 - alan.y0);              // duraktaki yavaş ilerleme ve dönüş payı
      kaydir[d.id] = sinirla(s, Math.min(0, alan.y0 + pay - enUst), Math.max(0, alan.y1 - pay - enAlt));
    }
  }
  return { merkez, uzak, r, hedef, zoom, tasan, kaydir, acikZoom: sinirla(uzak / (acikUzak * 1.04), 0.55, 1) };
}

/** Modelin film planı. veri: veri/<model>.json; agliKimlikler: ağı olan yapı id'leri (verilmezse tür 'ag' olanlar). */
export function planKur(veri, agliKimlikler, tamKapsam = false) {
  const tarif = TARIFLER[veri.model] ?? { latince: veri.ad, canli: null, duraklar: [] };
  const harita = new Map(veri.yapilar.map((y) => [y.id, y]));
  const ag = agliKimlikler ?? new Set(veri.yapilar.filter((y) => y.tur !== 'nokta').map((y) => y.id));
  const gorunumler = veri.gorunumler ?? ['kesit'];
  const ciftGorunum = gorunumler.includes('butun') && gorunumler.includes('kesit');
  const ana = anaGorunus(veri);
  const def = aciYap(veri.kamera?.[ana]?.yon ?? [0, 0, 1]);
  const atlanan = [], duraklar = [];
  for (const [id, ipucu] of filmDuraklari(veri, tarif.duraklar, tamKapsam)) {
    const y = harita.get(id);
    if (!y || !y.yildiz || !(y.tur === 'nokta' ? ag.has(y.tasiyici) : ag.has(id))) { atlanan.push(id); continue; }
    if (!tamKapsam && duraklar.length >= 16) continue;
    let k = aciYap(y.yildiz.kamera ?? [0, 0, 1]);
    const uzakAci = Math.abs(aciFarki(k.az, def.az)) > 80 * derece || Math.abs(k.el - def.el) > 60 * derece;
    const govde = veri.model === 'govdekas';
    if (uzakAci && !govde) k = def;                         // alttan ya da arkadan bakış filmde kopukluk yapar
    const sinir = govde ? Math.PI : 50 * derece;            // gövdede sırt kasları arkadan gösterilir
    duraklar.push({ id, ipucu, gizle: y.yildiz.gizle ?? [], gorunum: ciftGorunum ? y.yildiz.gorunum ?? ana : ana, latince: y.latince, turkce: y.turkce ?? '', nokta: y.tur === 'nokta',
      az: def.az + sinirla(aciFarki(k.az, def.az), -sinir, sinir), el: sinirla(k.el, def.el - 30 * derece, def.el + 30 * derece) });
  }
  const kafa = veri.model === 'kafatabani';
  const n = duraklar.length;
  const durakSure = kafa ? 3.1 : n >= 12 ? 3.2 : Math.min(4.5, Math.max(3, 40 / Math.max(n, 1)));
  const uzunluk = { giris: 6, yapi: 6, acilma: kafa ? 15 : 9, tur: n * durakSure, canli: kafa ? 6 : 10, kapanis: 6 };
  const toplam = () => Object.values(uzunluk).reduce((a, b) => a + b, 0);
  if (toplam() < 46) uzunluk.canli += 46 - toplam();
  const t = {}; let bas = 0;
  for (const [ad, u] of Object.entries(uzunluk)) { t[ad] = [bas, bas + u]; bas += u; }
  duraklar.forEach((d, i) => { d.bas = t.tur[0] + i * durakSure; d.son = d.bas + durakSure; });
  const bolumler = [
    { ad: 'Giriş', t: 0 }, { ad: 'Yapıya giriş', t: t.yapi[0] }, { ad: 'Açılma', t: t.acilma[0] },
    ...duraklar.map((d) => ({ ad: d.latince, t: d.bas + 1.3, latince: true })),
    ...(tarif.canli ? [{ ad: 'Organ çalışırken', t: t.canli[0] }] : []),
    { ad: 'Kapanış', t: t.kapanis[0] },
  ];
  // görünüş zaman çizgisi: durak görünüşü ve gövdede "arka duvar" girişi; değiştiği anlarda kısa geçiş yapılır
  const araliklar = [];
  if (veri.model === 'govdekas' && ciftGorunum) araliklar.push([t.yapi[0] + 0.8, t.yapi[1] - 0.8, 'kesit']);
  for (const d of duraklar) if (d.gorunum !== ana) araliklar.push([d.bas, d.son, d.gorunum]);
  return { araliklar, model: veri.model, ad: veri.ad, latince: tarif.latince, canliMetin: tarif.canli, sure: bas, t, durakSure, duraklar, atlanan, bolumler, def, ciftGorunum, ana, kafa };
}

/**
 * Filmin T anındaki durumu; aynı T her zaman aynı sonuç.
 * olcu: { acikZoom, zoom: {id: yakınlık} } (sahneden ölçülür; verilmezse varsayılan).
 */
export function durumAl(plan, T, olcu = {}) {
  const { t, def, duraklar, sure } = plan;
  T = ((T % sure) + sure) % sure;
  const acikZoom = olcu.acikZoom ?? 0.75;
  const zoomu = (d) => olcu.zoom?.[d.id] ?? 1.8;
  const tam = acilmaAni(plan, T);

  // kamera anahtarları: açı ve yakınlık sürekli hızlı eğriyle (duraklarda ağır ilerler, hiç sıçramaz)
  const D = derece;
  const k = (an, az, el, zoom) => ({ an, az, el, z: Math.log(zoom) });
  const bas = k(0, def.az - 30 * D, def.el + 4 * D, 0.95);
  const [a0, a1] = t.acilma;
  const anahtar = [
    bas,
    k(t.giris[1] - 0.8, def.az + 18 * D, def.el + 4 * D, 1),
    k(t.yapi[1] - 0.6, def.az - 3 * D, def.el, DALIS),            // yapıya giriş: bütünden kesit yüzüne tek dalış
    k(a0 + 3, def.az + (plan.kafa ? 25 : 12) * D, def.el + (plan.kafa ? -28 : 6) * D, acikZoom),
    k(a1 - 3.5, def.az - (plan.kafa ? 35 : 14) * D, def.el + (plan.kafa ? -10 : 2) * D, acikZoom),
    k(a1 - 0.2, def.az, def.el, 1),
  ];
  const hedefler = [{ an: 0, id: null }, { an: a1 - 0.2, id: null }];
  let oncekiZoom = 1;
  for (const d of duraklar) {
    const z = zoomu(d), once = anahtar.at(-1), arkadan = Math.abs(aciFarki(d.az, once.az)) > 1.6, varis = d.bas + (arkadan ? 2.3 : 1.2);   // yarım tur dönüş daha yavaş
    // geçiş: önce hafif geri çekil (nerede olduğun görünsün), sonra dal
    anahtar.push(
      k(d.bas + (arkadan ? 1.1 : 0.45), once.az + aciFarki(d.az, once.az) / 2, (once.el + d.el) / 2, Math.max(1, Math.min(oncekiZoom, z) * 0.68)),
      k(varis, d.az - 4 * D, d.el, z * 0.95),
      k(d.son - 0.1, d.az + 4 * D, d.el, z * 1.05),
    );
    hedefler.push({ an: d.bas - 0.05, id: hedefler.at(-1).id }, { an: varis, id: d.id });
    oncekiZoom = z;
  }
  anahtar.push(
    k(t.canli[0] + 1.8, def.az - 10 * D, def.el + 6 * D, 1.35),
    k(t.canli[1], def.az + 18 * D, def.el + 8 * D, 1.6),
    { ...bas, an: sure },
  );
  hedefler.push({ an: t.canli[0], id: hedefler.at(-1).id }, { an: t.canli[0] + 1.8, id: null }, { an: sure, id: null });
  for (let i = 1; i < anahtar.length; i++) anahtar[i].az = anahtar[i - 1].az + aciFarki(anahtar[i].az, anahtar[i - 1].az);
  let i = 0;
  while (i < hedefler.length - 2 && T >= hedefler[i + 1].an) i++;
  const A = hedefler[i], B = hedefler[i + 1];
  const az = egri(anahtar, 'az', T);
  const kamera = { az: Math.atan2(Math.sin(az), Math.cos(az)), el: egri(anahtar, 'el', T), zoom: Math.exp(egri(anahtar, 'z', T)),
    a: { id: A.id }, b: { id: B.id }, u: C.gecis(A.an, B.an, T) };

  // görünüm: kesit açılırken bütün maket öne doğru süpürülür, kapanışta geri gelir
  let gorunum = plan.ana, kirp = null;
  if (plan.ciftGorunum && plan.ana === 'kesit') {
    const ac = [t.yapi[0] + 0.3, t.yapi[0] + 3.3], kapa = [t.kapanis[0] + 1, t.kapanis[0] + 4];
    if (T < ac[0] || T >= kapa[1]) gorunum = 'butun';
    else if (T < ac[1]) { gorunum = 'butun'; kirp = C.gecis(ac[0], ac[1], T); }
    else if (T >= kapa[0]) { gorunum = 'butun'; kirp = 1 - C.gecis(kapa[0], kapa[1], T); }
  }

  const durak = duraklar.find((d) => T >= d.bas && T < d.son) ?? null;
  // yıldızı öbür görünüşte olan yapıya 0,6 sn'lik eriyerek geçilir
  let gecisG = null;
  const bakis = (an) => plan.araliklar.find(([a, b]) => an >= a && an < b)?.[2] ?? plan.ana;
  if (T >= Math.min(t.tur[0], t.yapi[0] + 0.4) && T < t.canli[1]) {
    const taban = plan.model === 'govdekas' || T >= t.tur[0];
    if (taban) {
      gorunum = bakis(T); kirp = null;
      const sinirlar = plan.araliklar.flatMap(([a, b]) => [a, b]);
      const s = sinirlar.find((x) => Math.abs(T - x) < 0.3);
      if (s !== undefined && bakis(s - 0.31) !== bakis(s + 0.31)) gecisG = { eski: bakis(s - 0.31), yeni: bakis(s + 0.31), p: C.gecis(s - 0.3, s + 0.3, T) };
    }
  }
  const vurguK = durak ? C.gecis(durak.bas + 0.25, durak.bas + 0.9, T) * (1 - C.gecis(durak.son - 0.45, durak.son, T)) : 0;
  const arkaDuvar = plan.model === 'govdekas' && plan.ciftGorunum && T >= t.yapi[0] && T < t.yapi[1];
  const bolum = T < t.giris[1] ? 'giris' : T < t.yapi[1] ? 'yapi' : T < t.acilma[1] ? 'acilma' : T < t.tur[1] ? 'tur' : T < t.canli[1] ? 'canli' : 'kapanis';
  const yazi = {
    giris: { ust: 'Film', baslik: plan.latince, alt: plan.ad, ipucu: '' },
    yapi: { ust: 'Yapıya giriş', baslik: plan.latince, alt: plan.ad, ipucu: arkaDuvar ? 'Ön duvar kalkıyor, arka duvar görünüyor.' : plan.ciftGorunum && plan.ana === 'kesit' ? 'Ön yarı kalkıyor, kesit yüzü görünüyor.' : 'Yakından bakıyoruz.' },
    acilma: { ust: 'Açılma', baslik: plan.latince, alt: plan.ad, ipucu: plan.kafa ? 'Her renk ayrı bir kemik: ayrılıyor, sonra yerine oturuyor.' : plan.model === 'govdekas' ? 'Kaslar yüzeyden derine kat kat soyuluyor, sonra geri geliyor.' : 'Parçalar birbirinden ayrılıp yerine oturuyor.' },
    tur: durak && { ust: `${duraklar.indexOf(durak) + 1} / ${duraklar.length}`, baslik: durak.latince, alt: durak.turkce, ipucu: durak.ipucu },
    canli: { ust: plan.canliMetin ? 'Organ çalışırken' : 'Bütünü', baslik: plan.latince, alt: plan.ad, ipucu: plan.canliMetin ?? 'Kemikler yerli yerinde.' },
    kapanis: { ust: 'Kapanış', baslik: plan.latince, alt: plan.ad, ipucu: '' },
  }[bolum] ?? { ust: '', baslik: '', alt: '', ipucu: '' };

  return { T, bolum, gorunum, kirp, gecisG, gizle: durak?.gizle ?? [], acil: tam, soyulma: plan.model === 'govdekas' ? tam : 0, vurgu: durak?.id ?? null, vurguK, kamera,
    genlik: C.zarf(T, sure) * (1 - tam), yazi };
}
const acilmaAni = (plan, T) => { const [a0, a1] = plan.t.acilma; return C.acilma(T, a0, a0 + 3, a1 - 3.5, a1 - 0.3); };

// ---------- 2. organ hareketi ----------
const HAVA = '#4fb8ff', LOKMA = '#ff9d2e', KIRLI = '#4d7dff', TEMIZ = '#ff4a3d', IDRAR = '#ffd84a', SAFRA = '#56d657', SALGI = '#fff08a', YOL = '#ffe08a';

function noktaTanesi(THREE, renk, adet, boy) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(adet * 3), 3));
  g.setAttribute('renk', new THREE.BufferAttribute(new Float32Array(adet * 3), 3));
  g.setAttribute('g', new THREE.BufferAttribute(new Float32Array(adet), 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: { uBoy: { value: boy }, uYuk: { value: 720 }, uSaydam: { value: 1 } },
    vertexShader: `attribute float g; attribute vec3 renk; uniform float uBoy, uYuk; varying vec3 vR; varying float vG;
      void main() { vR = renk; vG = g; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = g > 0.01 ? uBoy * projectionMatrix[1][1] * uYuk * 0.5 / -mv.z : 0.0; }`,
    fragmentShader: `uniform float uSaydam; varying vec3 vR; varying float vG;
      void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard;
        vec3 c = mix(vec3(1.0), vR, smoothstep(0.1, 0.55, r)); c = mix(c, vR * 0.45, smoothstep(0.72, 0.95, r));
        gl_FragColor = vec4(c, (1.0 - smoothstep(0.85, 1.0, r)) * vG * uSaydam);
        #include <colorspace_fragment>
      }`,
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false; p.renderOrder = 10;
  return p;
}
/** Derinlikli iz: duvarın önünde tam, arkasında soluk (aynı geometri, iki geçiş). */
function hayaletli(THREE, p, saydam) {
  p.material.depthTest = true;
  const h = new THREE.Points(p.geometry, p.material.clone());
  h.material.depthTest = false; h.material.uniforms.uSaydam.value = saydam; h.material.uniforms.uYuk = p.material.uniforms.uYuk;
  h.frustumCulled = false; h.renderOrder = 9;
  return h;
}

/**
 * Boru ağlarının hacmi içinde yollar: ağlar ızgaraya (voksel) çevrilir, duvardan uzak voksellerden geçen en kısa yol aranır.
 * uclar: başlangıç ağları (en uzak uçları seçilir). hedef: 'alt' (en alt nokta) ya da 'x' (merkeze en yakın uç).
 */
export function boruYollari(THREE, aglar, uclar, hedef, adet, merkez) {
  if (!aglar.length || !uclar.length) return [];
  const kutu = new THREE.Box3();
  for (const a of aglar) kutu.expandByObject(a);
  const boy = kutu.getSize(new THREE.Vector3());
  const h = Math.max(0.09, Math.cbrt((boy.x * boy.y * boy.z) / 500000));
  const nx = Math.ceil(boy.x / h) + 3, ny = Math.ceil(boy.y / h) + 3, nz = Math.ceil(boy.z / h) + 3, N = nx * ny * nz;
  const o = kutu.min.clone().addScalar(-h);
  const dolu = new Uint8Array(N), kesisim = new Map();
  const A = new THREE.Vector3(), B = new THREE.Vector3(), Cc = new THREE.Vector3();
  // her (i, j) sütununda z boyunca ışın; her ağ ayrı tek-çift sayılır (ağlar üst üste binebilir)
  for (const ag of aglar) {
    const p = ag.geometry.attributes.position, ix = ag.geometry.index, n = ix ? ix.count : p.count;
    kesisim.clear();
    for (let t = 0; t < n; t += 3) {
      for (const [v, k] of [[A, 0], [B, 1], [Cc, 2]]) v.fromBufferAttribute(p, ix ? ix.getX(t + k) : t + k).applyMatrix4(ag.matrixWorld);
      const alan = (B.x - A.x) * (Cc.y - A.y) - (Cc.x - A.x) * (B.y - A.y);
      if (Math.abs(alan) < 1e-12) continue;
      const i0 = Math.ceil((Math.min(A.x, B.x, Cc.x) - o.x) / h - 0.5), i1 = Math.floor((Math.max(A.x, B.x, Cc.x) - o.x) / h - 0.5);
      const j0 = Math.ceil((Math.min(A.y, B.y, Cc.y) - o.y) / h - 0.5), j1 = Math.floor((Math.max(A.y, B.y, Cc.y) - o.y) / h - 0.5);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = o.x + (i + 0.5) * h + 1.3e-4, y = o.y + (j + 0.5) * h + 0.7e-4;
        const u = ((x - A.x) * (Cc.y - A.y) - (Cc.x - A.x) * (y - A.y)) / alan, w = ((B.x - A.x) * (y - A.y) - (x - A.x) * (B.y - A.y)) / alan;
        if (u < 0 || w < 0 || u + w > 1) continue;
        const s = i + nx * j;
        if (!kesisim.has(s)) kesisim.set(s, []);
        kesisim.get(s).push(A.z + u * (B.z - A.z) + w * (Cc.z - A.z));
      }
    }
    for (const [s, z] of kesisim) {
      z.sort((a, b) => a - b);
      for (let q = 0; q + 1 < z.length; q += 2) for (let k = Math.ceil((z[q] - o.z) / h - 0.5); k <= Math.floor((z[q + 1] - o.z) / h - 0.5); k++) dolu[s + nx * ny * k] = 1;
    }
  }
  const komsu = [1, -1, nx, -nx, nx * ny, -nx * ny];
  // duvara uzaklık (adım)
  const derin = new Uint8Array(N);
  let sira = [];
  for (let s = 0; s < N; s++) if (dolu[s] && komsu.some((d) => !dolu[s + d])) { derin[s] = 1; sira.push(s); }
  for (let d = 2; sira.length && d < 40; d++) {
    const yeni = [];
    for (const s of sira) for (const k of komsu) { const q = s + k; if (dolu[q] && !derin[q]) { derin[q] = d; yeni.push(q); } }
    sira = yeni;
  }
  const yeri = (s) => new THREE.Vector3(o.x + ((s % nx) + 0.5) * h, o.y + ((Math.floor(s / nx) % ny) + 0.5) * h, o.z + (Math.floor(s / (nx * ny)) + 0.5) * h);
  const ic = [];
  for (let s = 0; s < N; s++) if (dolu[s]) ic.push(s);
  if (ic.length < 10) return [];
  let son = ic[0], en = Infinity;
  for (const s of ic) { const p = yeri(s); const d = hedef === 'alt' ? p.y - derin[s] * 1e-3 : Math.abs(p.x - merkez.x); if (d < en) { en = d; son = s; } }
  // hedeften dışa en ucuz yol: duvara yakın voksel pahalı, ağlar arası boşluk ancak gerekirse geçilir
  const yol = new Float64Array(N).fill(Infinity), onceki = new Int32Array(N).fill(-1);
  const kuyruk = [[0, son]];
  yol[son] = 0;
  const it = (e) => { kuyruk.push(e); let i = kuyruk.length - 1; while (i) { const u = (i - 1) >> 1; if (kuyruk[u][0] <= e[0]) break; kuyruk[i] = kuyruk[u]; i = u; } kuyruk[i] = e; };
  const al = () => { const bas = kuyruk[0], e = kuyruk.pop(); if (kuyruk.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= kuyruk.length) break; if (c + 1 < kuyruk.length && kuyruk[c + 1][0] < kuyruk[c][0]) c++; if (kuyruk[c][0] >= e[0]) break; kuyruk[i] = kuyruk[c]; i = c; } kuyruk[i] = e; } return bas; };
  const xy = nx * ny;
  while (kuyruk.length) {
    const [d, s] = al();
    if (d > yol[s]) continue;
    for (const k of komsu) {
      const q = s + k;
      if (q < xy || q >= N - xy) continue;
      const i = q % nx, j = Math.floor(q / nx) % ny;
      if (i === 0 || j === 0 || i === nx - 1 || j === ny - 1) continue;
      const yeni = d + (dolu[q] ? 1 / (derin[q] * derin[q]) : 60);
      if (yeni < yol[q]) { yol[q] = yeni; onceki[q] = s; it([yeni, q]); }
    }
  }
  // başlangıçlar: uç ağlarının içindeki voksellerden birbirine ve hedefe en uzak olanlar
  const ucKutu = new THREE.Box3();
  for (const a of uclar) ucKutu.expandByObject(a);
  const aday = ic.filter((s) => Number.isFinite(yol[s]) && ucKutu.containsPoint(yeri(s)) && derin[s] >= 1);
  const secilen = [];
  for (let n = 0; n < adet && aday.length; n++) {
    let iyi = null, puan = -1;
    for (const s of aday) { const p = yeri(s); const d = Math.min(p.distanceTo(yeri(son)), ...secilen.map((x) => p.distanceTo(yeri(x)))); if (d > puan) { puan = d; iyi = s; } }
    if (puan < h * 4) break;
    secilen.push(iyi);
  }
  return secilen.map((s) => {
    const nokta = [];
    for (let q = s; q >= 0; q = onceki[q]) nokta.push(yeri(q));
    // ızgara basamaklarını yumuşat, seyrelt
    for (let tur = 0; tur < 3; tur++) for (let i = 1; i < nokta.length - 1; i++) nokta[i].lerp(nokta[i - 1].clone().add(nokta[i + 1]).multiplyScalar(0.5), 0.5);
    const seyrek = nokta.filter((_, i) => i % 3 === 0 || i === nokta.length - 1);
    seyrek.ic = nokta.filter((p) => dolu[Math.floor((p.x - o.x) / h) + nx * Math.floor((p.y - o.y) / h) + xy * Math.floor((p.z - o.z) / h)]).length / nokta.length;
    return seyrek;
  }).filter((p) => p.length > 2);
}

/** Model başına bir kez: merkezler, düğümler, yollar, ışıklı izler, açılma ötelemeleri. */
export function canliHazirla(THREE, model) {
  if (model.canli) return model.canli;
  const { veri, parcalar, kok } = model;
  const harita = new Map(veri.yapilar.map((y) => [y.id, y]));
  const ana = anaGorunus(veri);
  kok.updateMatrixWorld(true);
  const tumu = new THREE.Box3();
  const bilgi = new Map();
  for (const [id, p] of parcalar) {
    const aglar = [...p.tek, ...p[ana]];
    const kullan = aglar.length ? aglar : [...p.butun, ...p.kesit];
    const kutu = new THREE.Box3();
    for (const a of kullan) kutu.expandByObject(a);
    if (kutu.isEmpty()) continue;
    tumu.union(kutu);
    const dugumler = new Set();
    for (const a of [...p.tek, ...p.kesit, ...p.butun]) { let o = a; while (o.parent && o.parent !== kok) o = o.parent; dugumler.add(o); }
    bilgi.set(id, { kutu, c: kutu.getCenter(new THREE.Vector3()), boy: kutu.getSize(new THREE.Vector3()), dugumler: [...dugumler].map((o) => ({ o, yer: o.position.clone() })),
      aglar: [...p.tek, ...p.kesit, ...p.butun], yapi: harita.get(id) });
  }
  const C0 = tumu.getCenter(new THREE.Vector3());
  const R = tumu.getSize(new THREE.Vector3()).length() / 2;

  // açılma: merkezden dışa; üst üste binen kutular birkaç adımda itilir
  const sagital = Math.abs(veri.kamera?.[ana]?.yon?.[0] ?? 0) > 0.7;
  // başta 59 parçanın hepsi oynarsa okunmuyor: yalnız sorulan yapılar ayrılır, bağlam yerinde kalır
  const oynayan = [...bilgi].filter(([id, b]) => !b.aglar.some((a) => a.material.userData.dolgu) && id !== 'cutis' && !(veri.model === 'bas' && b.yapi?.soru === false));
  const kafa = veri.model === 'kafatabani';
  const oteleme = new Map(oynayan.map(([id, b]) => {
    const d = b.c.clone().sub(C0);
    const o = d.clone().multiplyScalar(kafa ? 0.55 : 0.34).add(d.lengthSq() > 1e-6 ? d.clone().normalize().multiplyScalar(R * (kafa ? 0.12 : 0.07)) : new THREE.Vector3());
    if (sagital) o.x *= 0.15;
    return [id, o];
  }));
  for (let tur = 0; tur < 24; tur++) for (const [i, a] of oynayan) for (const [j, b] of oynayan) {
    if (i >= j) continue;
    const fark = a.c.clone().add(oteleme.get(i)).sub(b.c.clone().add(oteleme.get(j)));
    const bx = (a.boy.x + b.boy.x) * 0.3 - Math.abs(fark.x), by = (a.boy.y + b.boy.y) * 0.3 - Math.abs(fark.y), bz = (a.boy.z + b.boy.z) * 0.3 - Math.abs(fark.z);
    if (bx <= 0 || by <= 0 || bz <= 0) continue;
    if (sagital) fark.x = 0;
    const it = (fark.lengthSq() > 1e-6 ? fark.normalize() : new THREE.Vector3(0, 1, 0)).multiplyScalar(R * 0.004);
    oteleme.get(i).add(it); oteleme.get(j).sub(it);
  }
  for (const o of oteleme.values()) o.clampLength(0, R * (kafa ? 0.6 : 0.45));
  if (veri.model === 'govdekas') {
    // soyulma: kat yana ve öne kayarken erir (kameranın önünü kapatmaz)
    oteleme.clear();
    for (const [id, b] of bilgi) if (id in KATMAN) oteleme.set(id, new THREE.Vector3((Math.sign(b.c.x - C0.x) || 1) * R * 0.16, 0, R * 0.05));
  }

  const grup = new THREE.Group();
  grup.visible = false;
  const onu = new THREE.Vector3(...(veri.kamera?.[ana]?.yon ?? [0, 0, 1])).normalize().multiplyScalar(sagital ? 1.2 : 0.3);
  // yol durağı: yapı merkezi, "id:ust" / "id:alt" uç, "id:nokta" yıldız yeri, "id:hat" boru orta hattı (yukarıdan aşağı;
  // "hatx": yanlardan orta hatta doğru). Orta hat, köşelerin dilim ortalamasıdır.
  const orta = (b, eksen) => {
    const dilim = Array.from({ length: 8 }, () => [new THREE.Vector3(), 0]), v = new THREE.Vector3();
    const min = b.kutu.min[eksen], boy = b.kutu.max[eksen] - min || 1;
    for (const a of b.aglar) {
      const p = a.geometry.attributes.position;
      for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(a.matrixWorld); const d = dilim[Math.min(7, Math.floor(((v[eksen] - min) / boy) * 8))]; d[0].add(v); d[1]++; }
    }
    const nokta = dilim.filter((d) => d[1]).map((d) => d[0].divideScalar(d[1]));
    if (eksen === 'y') return nokta.reverse();
    return Math.abs(nokta[0].x - C0.x) > Math.abs(nokta.at(-1).x - C0.x) ? nokta : nokta.reverse();
  };
  const yer = (ad) => {
    const [id, uc] = ad.split(':');
    const b = bilgi.get(id), y = harita.get(id);
    let v = null;
    if ((uc === 'hat' || uc === 'hatx') && b) return orta(b, uc === 'hat' ? 'y' : 'x').map((q) => { if (sagital) q.x = 0; return q.add(onu); });
    if ((y?.tur === 'nokta' || uc === 'nokta') && y?.yildiz) { v = new THREE.Vector3(...y.yildiz.nokta); if (sagital) v.x = 0; }
    else if (b) { v = b.c.clone(); if (uc === 'ust') v.y = b.kutu.max.y; if (uc === 'alt') v.y = b.kutu.min.y; if (sagital) v.x = 0; }
    return v?.add(onu) ?? null;
  };
  const yollar = [];
  const m = veri.model;
  const yol = (duraklar, renk, o = {}) => {
    const adlar = [];                                      // her kontrol noktasının yapısı: gizli görünüşte taneler oraya varmadan söner
    const p = o.hazir ?? duraklar.flatMap((ad) => { const v = [yer(ad)].flat().filter(Boolean); adlar.push(...v.map(() => ad.split(':')[0])); return v; });
    if (p.length < 2) return;
    const egri = new THREE.CatmullRomCurve3(p, false, 'centripetal');
    const adet = o.adet ?? 22;
    const nokta = noktaTanesi(THREE, renk, adet, o.boy ?? R * 0.03);
    const c = new THREE.Color(renk);
    for (let i = 0; i < adet; i++) nokta.geometry.attributes.renk.setXYZ(i, c.r, c.g, c.b);
    grup.add(nokta);
    let hayalet = null;
    if (m === 'kalp' || m === 'bobrek' || m === 'retroperiton') { hayalet = hayaletli(THREE, nokta, m === 'bobrek' ? 0.85 : 0.4); grup.add(hayalet); }   // böbrekte borular kapalıdır: iz içeriden belli olmalı
    yollar.push({ egri, nokta, hayalet, ic: o.hazir?.ic, adet, tur: o.tur ?? 'akis', sure: o.sure ?? 6, sac: o.sac, duraklar: p, adlar });
  };
  if (m === 'kalp') {
    yol(['v-cava-superior:ust', 'atrium-dextrum', 'valva-atrioventricularis-dextra', 'ventriculus-dexter', 'valva-trunci-pulmonalis', 'truncus-pulmonalis:ust'], KIRLI, { tur: 'kalp', adet: 34 });
    yol(['v-cava-inferior:alt', 'atrium-dextrum', 'valva-atrioventricularis-dextra', 'ventriculus-dexter', 'valva-trunci-pulmonalis', 'truncus-pulmonalis:ust'], KIRLI, { tur: 'kalp', adet: 24 });
    yol(['vv-pulmonales', 'atrium-sinistrum', 'valva-atrioventricularis-sinistra', 'ventriculus-sinister', 'valva-aortae', 'arcus-aortae:ust'], TEMIZ, { tur: 'kalp', adet: 48 });
  } else if (m === 'retroperiton') {
    const iz = { adet: 26, sure: 5, sac: 0, boy: R * 0.024 };
    yol([], TEMIZ, { ...iz, hazir: orta(bilgi.get('aorta-abdominalis'), 'y') });
    yol([], KIRLI, { ...iz, hazir: orta(bilgi.get('v-cava-inferior'), 'y').reverse() });
  } else if (m === 'bobrek') {
    // yollar borunun kendi hacminden bulunur (kaliksler dallıdır, merkez noktaları borudan çıkar)
    const ag = (ids) => ids.flatMap((id) => bilgi.get(id)?.aglar ?? []);
    const idrar = boruYollari(THREE, ag(['calix-renalis-minor', 'calix-renalis-major', 'pelvis-renalis', 'ureter']), ag(['calix-renalis-minor']), 'alt', 3);
    idrar.forEach((nokta, i) => yol([], IDRAR, { hazir: nokta, adet: i ? 22 : 36, sure: 8 + i, boy: R * 0.026, sac: 0 }));
    const kan = boruYollari(THREE, ag(['a-renalis']), ag(['a-renalis']), 'x', 1, C0);
    kan.forEach((nokta) => yol([], TEMIZ, { hazir: nokta, adet: 14, sure: 4, boy: R * 0.022, sac: 0 }));
  } else if (m === 'akciger') {
    for (const [ana_, lob] of [['bronchus-principalis-dexter', 'lobus-superior-dexter'], ['bronchus-principalis-dexter', 'lobus-medius-dexter'], ['bronchus-principalis-dexter', 'lobus-inferior-dexter'], ['bronchus-principalis-sinister', 'lobus-superior-sinister'], ['bronchus-principalis-sinister', 'lobus-inferior-sinister']]) {
      yol(['trachea:hat', ana_, lob], HAVA, { tur: 'hava', adet: 9 });
    }
  } else if (m === 'bas') {
    yol(['nasus', 'concha-nasalis-inferior', 'choana', 'pars-nasalis-pharyngis', 'pars-oralis-pharyngis', 'aditus-laryngis', 'cavitas-infraglottica', 'trachea:hat'], HAVA, { tur: 'bas-hava', adet: 34 });
    yol(['labium-inferius', 'cavitas-oris-propria', 'uvula-palatina', 'pars-oralis-pharyngis', 'pars-laryngea-pharyngis', 'oesophagus:hat'], LOKMA, { tur: 'lokma', adet: 14, boy: R * 0.04 });
  } else if (m === 'girtlak') {
    yol(['trachea:alt', 'cavitas-infraglottica', 'rima-glottidis', 'vestibulum-laryngis', 'cartilago-epiglottica:ust'], HAVA, { tur: 'girtlak', adet: 20 });
  } else if (m === 'pankreas') {
    yol(['ductus-hepaticus-communis:ust', 'ductus-choledochus', 'ampulla-hepatopancreatica', 'papilla-duodeni-major', 'pars-descendens-duodeni:alt'], SAFRA, { adet: 20, sure: 7 });
    yol(['vesica-biliaris', 'ductus-cysticus', 'ductus-choledochus', 'ampulla-hepatopancreatica', 'papilla-duodeni-major'], SAFRA, { adet: 16, sure: 6 });
    yol(['cauda-pancreatis', 'corpus-pancreatis', 'collum-pancreatis', 'caput-pancreatis', 'ampulla-hepatopancreatica', 'papilla-duodeni-major', 'pars-descendens-duodeni:alt'], SALGI, { adet: 24, sure: 7 });
  } else if (m === 'kadinpelvis') {
    yol(['ovarium', 'tuba-uterina:ust', 'tuba-uterina', 'fundus-uteri', 'cavitas-uteri'], YOL, { adet: 18, sure: 9 });
  } else if (m === 'erkekpelvis') {
    yol(['testis', 'epididymis', 'funiculus-spermaticus', 'ductus-deferens', 'vesicula-seminalis', 'prostata', 'pars-prostatica-urethrae', 'corpus-spongiosum-penis', 'glans-penis'], YOL, { adet: 46, sure: 12 });
  }
  model.canli = { THREE, bilgi, C0, R, oteleme, grup, yollar, ana, harita, sagital };
  return model.canli;
}

const yazBolge = (u, liste) => {
  for (let i = 0; i < u.uBolgeC.value.length; i++) {
    const b = liste[i];
    if (b) { u.uBolgeC.value[i].set(b.c.x, b.c.y, b.c.z, b.r); u.uBolgeD.value[i].set(b.t?.[0] ?? 0, b.t?.[1] ?? 0, b.t?.[2] ?? 0, b.s ?? 0); }
    else u.uBolgeC.value[i].w = 0;
  }
};

/** Kalp: bütün görünüşte kan duvarın içindedir; yalnız soluk hayalet kalır. */
export function butunGorunum(model, butun) {
  for (const y of model?.canli?.yollar ?? []) if (y.hayalet) y.nokta.visible = !butun;
}
export function canliSifirla(model) {
  const k = model?.canli;
  if (!k) return;
  k.grup.visible = false;
  for (const b of k.bilgi.values()) for (const a of b.aglar) {
    const u = a.material.userData.u;
    yazBolge(u, []);
    u.uAlan.value = 1; u.uSis.value = 0; u.uDonA.value = 0; u.uOtele.value.set(0, 0, 0); u.uKapakE.value.w = 0; u.uSoluk.value.w = 0; u.uDalga.value = 0;
  }
}

/** Organın t anındaki hareketi; genlik 0..1 (0: duruş hâli). */
/** Yol parametresi s'te görünürlük: sıradaki (ya da geride kalan) yapı bu görünüşte yoksa tane solar. */
export function izGorunurlugu(varMi, s) {
  const n = varMi.length - 1;
  if (n < 1) return 1;
  const x = C.kirp(s) * n, j = Math.min(n - 1, Math.floor(x)), u = x - j;
  if (varMi[j] && varMi[j + 1]) return 1;
  if (varMi[j]) return 1 - C.gecis(0, 0.55, u);
  if (varMi[j + 1]) return C.gecis(0.45, 1, u);
  return 0;
}

export function canliUygula(model, t, genlik, gorunum) {
  const k = model.canli, { bilgi, R } = k, m = model.veri.model;
  const V3 = k.THREE.Vector3;
  const al = (id) => bilgi.get(id);
  const bolgeler = [];
  const bolge = (id, s, oran = 0.55, tasi) => { const b = al(id); if (b) bolgeler.push({ c: b.c, r: Math.max(b.boy.x, b.boy.y, b.boy.z) * oran, s: s * genlik, t: tasi }); };
  const her = (f) => { for (const [id, b] of bilgi) for (const a of b.aglar) f(a.material.userData.u, id, b); };
  const g = genlik;

  if (m === 'kalp') {
    const h = C.kalp(t);
    bolge('atrium-dextrum', -0.13 * h.atrium); bolge('atrium-sinistrum', -0.13 * h.atrium);
    bolge('ventriculus-dexter', -0.11 * h.ventrikul); bolge('ventriculus-sinister', -0.13 * h.ventrikul);
  } else if (m === 'pankreas') {
    bolge('vesica-biliaris', -0.08 * (0.5 - 0.5 * Math.cos(t * 1.3)), 0.6);
  } else if (m === 'kadinpelvis' || m === 'erkekpelvis') {
    bolge('vesica-urinaria', 0.14 * C.mesane(t) - 0.05, 0.6);
  } else if (m === 'perine') {
    const c = C.perine(t) * g;
    bolgeler.push({ c: k.C0.clone().setY(k.C0.y - R * 0.25), r: R * 0.42, t: [0, R * 0.09 * c, 0] });
    const s = al('m-sphincter-ani-externus');
    if (s) bolgeler.push({ c: s.c, r: Math.max(s.boy.x, s.boy.z) * 0.7, s: -0.22 * c });
  } else if (m === 'girtlak') {
    const tel = al('lig-vocale') ?? al('plica-vocalis');
    if (tel) bolgeler.push(C.sesBolgesi(tel.c, t, g));              // tel ve komşu mukoza aynı yumuşak alanla açılır
  }
  her((u, id, b) => {
    yazBolge(u, bolgeler);
    // sert dokular yumuşak alanla bükülmez
    u.uAlan.value = (m === 'perine' && b.yapi?.doku === 'kemik') || (m === 'girtlak' && ['kemik', 'kikirdak'].includes(b.yapi?.doku)) ? 0 : 1;
    u.uSis.value = 0; u.uDonA.value = 0; u.uOtele.value.set(0, 0, 0); u.uKapakE.value.w = 0; u.uSoluk.value.w = 0; u.uDalga.value = 0;
  });

  if (m === 'kalp') {
    const h = C.kalp(t);
    const kapak = (id, once, sonra, acik) => {
      const b = al(id), a = al(once), c = al(sonra);
      if (!b || !a || !c) return;
      const eksen = c.c.clone().sub(a.c).normalize();
      const r = Math.max(b.boy.x, b.boy.y, b.boy.z) * 0.5;
      for (const ag of b.aglar) { const u = ag.material.userData.u; u.uKapakC.value.set(b.c.x, b.c.y, b.c.z, r); u.uKapakE.value.set(eksen.x, eksen.y, eksen.z, acik * g); }
    };
    kapak('valva-atrioventricularis-dextra', 'atrium-dextrum', 'ventriculus-dexter', h.av);
    kapak('valva-atrioventricularis-sinistra', 'atrium-sinistrum', 'ventriculus-sinister', h.av);
    kapak('valva-trunci-pulmonalis', 'ventriculus-dexter', 'truncus-pulmonalis', h.ya);
    kapak('valva-aortae', 'ventriculus-sinister', 'arcus-aortae', h.ya);
  } else if (m === 'akciger') {
    const h = C.soluk(t);
    const ust = Math.max(al('lobus-superior-dexter')?.kutu.max.y ?? k.C0.y + R * 0.6, al('lobus-superior-sinister')?.kutu.max.y ?? 0);
    const d = al('diaphragma');
    her((u) => { u.uSoluk.value.set(ust, d?.kutu.max.y ?? k.C0.y - R * 0.3, d?.kutu.min.y ?? k.C0.y - R * 0.6, h.diyaframY * g); u.uSolukC.value.copy(k.C0); });
  } else if (m === 'girtlak') {
    const h = C.girtlak(t);
    const yuksel = 1.3 * h.yukselme * g;
    her((u, id) => { u.uOtele.value.set(0, id === 'trachea' ? 0 : id === 'os-hyoideum' ? yuksel * 0.6 : yuksel, 0); });
    uza(al('trachea'), yuksel);
    epiglot(al('cartilago-epiglottica'), -1.0 * h.epiglot * g, yuksel);
  } else if (m === 'bas') {
    const h = C.bas(t);
    const yuksel = 1.1 * h.yukselme * g;
    uza(al('trachea'), yuksel);
    for (const id of ['cartilago-thyroidea', 'cartilago-cricoidea', 'mm-laryngis', 'os-hyoideum', 'paries-larynx']) {
      for (const a of al(id)?.aglar ?? []) a.material.userData.u.uOtele.value.y = id === 'paries-larynx' ? yuksel * 0.4 : yuksel;
    }
    epiglot(al('cartilago-epiglottica'), -1.05 * h.epiglot * g, yuksel);
    const damak = al('palatum-molle');
    if (damak) for (const a of damak.aglar) { const u = a.material.userData.u; u.uDonP.value.set(0, damak.c.y, damak.kutu.max.z); u.uDonA.value = 0.5 * h.damak * g; }
  } else if (m === 'govdekas') {
    const sira = { 'm-pectoralis-major': 0, 'm-pectoralis-minor': 0, 'm-serratus-anterior': 1, 'm-rectus-abdominis': 1, 'm-obliquus-externus': 2, 'm-obliquus-internus': 3, 'm-transversus-abdominis': 3 };
    for (const [id, s] of Object.entries(sira)) for (const a of al(id)?.aglar ?? []) {
      const u = a.material.userData.u, z = C.kasilma(t, s) * g;
      u.uDalga.value = z; u.uSis.value = R * 0.008 * z; u.uDalgaT.value = t;
    }
  }
  // trakea kopmaz: üst ucu gırtlakla yükselir, alt ucu yerinde kalır (boru uzar)
  function uza(b, yuksel) {
    for (const a of b?.aglar ?? []) a.material.userData.u.uSoluk.value.set(b.kutu.min.y, b.kutu.max.y, -1000, yuksel);
  }
  function epiglot(b, aci, yuksel) {
    if (!b) return;
    for (const a of b.aglar) { const u = a.material.userData.u; u.uDonP.value.set(0, b.kutu.min.y, b.c.z); u.uDonA.value = aci; u.uOtele.value.y = yuksel; }
  }

  // ışıklı izler
  k.grup.visible = g > 0.01;
  if (!k.grup.visible) return;
  const p = new V3();
  k.yollar.forEach((y, yi) => {
    const yer = y.nokta.geometry.attributes.position, gor = y.nokta.geometry.attributes.g;
    // yalnız kesitte: o görünüşte ağı olmayan yapı (ör. truncus pulmonalis) gizlidir
    const varMi = gorunum === 'kesit' && y.adlar?.length ? y.adlar.map((id) => { const q = model.parcalar.get(id); return !q || q.tek.length > 0 || q.kesit.length > 0; }) : null;
    for (let i = 0; i < y.adet; i++) {
      const kaydir = (i + (yi % 3) * 0.33) / y.adet;
      let s, a = 1;
      if (y.tur === 'kalp') {
        // eğrinin 6 durağı eşit aralıklı; yol parametresi kapak yerlerine oturacak şekilde eşlenir
        const h = C.kanTanesi(t, kaydir);
        const durak = [0, C.YOL.atrium, C.YOL.avKapak, C.YOL.ventrikul, C.YOL.yaKapak, 1];
        let j = 0; while (j < 4 && h.s > durak[j + 1]) j++;
        s = (j + C.kirp((h.s - durak[j]) / (durak[j + 1] - durak[j]))) / 5;
        a = h.gorunur;
      } else {
        if (y.tur === 'hava') s = C.havaTanesi(t, kaydir).s;
        else if (y.tur === 'bas-hava') { s = C.akis(t, kaydir, 4); a = C.bas(t).hava; }
        else if (y.tur === 'lokma') { const h = C.bas(t); s = C.kirp(h.lokma - (i / y.adet) * 0.1); a = h.lokmaVar; }
        else if (y.tur === 'girtlak') { const h = C.girtlak(t); s = C.akis(t, kaydir, 3.5); a = h.aciklik * (1 - h.yutma); }
        else s = C.akis(t, kaydir, y.sure);
        if (y.tur !== 'lokma') a *= C.gecis(0, 0.07, s) * (1 - C.gecis(0.93, 1, s));
      }
      y.egri.getPoint(C.kirp(s), p);
      // küçük saçılma: iz tek çizgi gibi durmasın
      const sac = y.sac ?? R * (y.tur === 'kalp' ? 0.05 : y.tur === 'lokma' ? 0.012 : 0.01);
      yer.setXYZ(i, p.x + sac * Math.sin(i * 12.9), p.y + sac * Math.sin(i * 7.3 + 2), p.z + sac * Math.sin(i * 4.1 + 5));
      gor.setX(i, a * g * (varMi ? izGorunurlugu(varMi, s) : 1));
    }
    yer.needsUpdate = true; gor.needsUpdate = true;
  });
}
export const parcacikBoyu = (model, yukseklik) => { for (const y of model?.canli?.yollar ?? []) y.nokta.material.uniforms.uYuk.value = yukseklik; };

// ---------- 3. oynatıcı ----------
const el = (etiket, o = {}, ...cocuk) => {
  const e = document.createElement(etiket);
  for (const [k, v] of Object.entries(o)) { if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v); }
  e.append(...cocuk);
  return e;
};
const saatYaz = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** ana.js bağlamı: { THREE, renderer, sahne, tuval, model(), azHareket, boya(), isaretKoy(sprite), yenidenBoyutla() } */
export function filmKur(x) {
  const { THREE, renderer, sahne, tuval } = x;
  const kamera = new THREE.PerspectiveCamera(30, 16 / 9, 0.5, 2000);
  let acik = false, model = null, plan = null, olcu = null, T = 0, oynuyor = false, hiz = 1, onceki = null, kayitta = false, iptal = false;
  let tut = null, sonEtkilesim = 0, oAz = 0, oEl = 0, kirli = true, bolumAcik = false, sonDurum = null, sonBaslik = '';

  const yaziUst = el('p', { class: 'fUst' }), yaziBaslik = el('p', { class: 'fBaslik', lang: 'la' }), yaziAlt = el('p', { class: 'fAlt' }), yaziIpucu = el('p', { class: 'fIpucu' });
  const yaziKutu = el('div', { id: 'filmYazi' }, yaziUst, yaziBaslik, yaziAlt, yaziIpucu);
  const dugmeOynat = el('button', { type: 'button', onclick: () => oynat(!oynuyor) }, 'Oynat');
  const cubuk = el('input', { type: 'range', min: '0', max: '60', step: '0.05', value: '0', 'aria-label': 'Film zamanı', oninput: () => { T = Number(cubuk.value); oAz = oEl = 0; kirli = true; dokunuldu(); } });
  const sureYazi = el('span', { class: 'fSure' }, '0:00');
  const dugmeHiz = el('button', { type: 'button', 'aria-label': 'Oynatma hızı', onclick: () => { hiz = hiz === 1 ? 1.5 : hiz === 1.5 ? 0.5 : 1; dugmeHiz.textContent = `${String(hiz).replace('.', ',')}x`; dokunuldu(); } }, '1x');
  const dugmeBolum = el('button', { type: 'button', 'aria-expanded': 'false', onclick: () => bolumAc(!bolumAcik) }, 'Bölümler');
  const dugmeKayit = el('button', { type: 'button', onclick: () => (kayitta ? (iptal = true) : kaydet()) }, 'MP4 kaydet');
  const bilgi = el('p', { class: 'fBilgi', role: 'status' });
  const kumanda = el('div', { id: 'filmKumanda' }, dugmeOynat, cubuk, sureYazi, dugmeHiz, dugmeBolum, dugmeKayit, bilgi);
  const bolumler = el('ol', { id: 'bolumler', 'aria-label': 'Bölümler' });
  bolumler.hidden = true;
  const kutu = el('section', { id: 'film', 'aria-label': 'Film' }, yaziKutu, kumanda, bolumler);
  kutu.hidden = true;
  document.body.append(kutu);

  // ---- yerleşim: maket bütün ekranı kullanır (taşabilir); yazı ve çubuklar yumuşak zemin geçişiyle üstünde yüzer ----
  const yerlesim = (W = innerWidth, H = innerHeight, kayit = false) => ({ W, H, ...filmAlani(W, H, { kayit, bolum: !kayit && bolumAcik }) });
  function yerlestir() {
    const y = yerlesim(), liste = bolumAcik && !y.genis ? Math.round(y.H * 0.3) : 0;
    yaziKutu.classList.toggle('genis', y.genis); kumanda.classList.toggle('genis', y.genis);
    Object.assign(yaziKutu.style, y.genis ? { left: '0px', bottom: '0px', width: `${y.sutun}px` } : { left: '0px', bottom: `${y.kontrol + liste}px`, width: '100%' });
    Object.assign(kumanda.style, y.genis ? { left: `${y.sutun}px`, bottom: '0px', width: `${y.x1 + 12 - y.sutun}px`, height: `${y.kontrol}px` }
      : { left: '0px', bottom: `${liste}px`, width: '100%', height: `${y.kontrol}px` });
    Object.assign(bolumler.style, y.genis ? { top: '0px', right: '0px', left: 'auto', width: '300px', height: '100%' }
      : { top: `${y.H - liste}px`, left: '0px', right: '0px', width: '100%', height: `${liste}px` });
    olcu = null; kirli = true;
  }

  // ---- sahne ölçüsü: kamera maketin içine giremez, yaklaşma mercekle (zoom) olur ----
  function olc(yer) {
    const k = canliHazirla(THREE, model);
    const noktalar = new Map(), acikNoktalar = [], v = new THREE.Vector3();
    model.kok.updateMatrixWorld(true);
    for (const [id, b] of k.bilgi) {
      const o = k.oteleme.get(id), liste = [];
      for (const a of b.aglar) {
        const p = a.geometry.attributes.position, adim = Math.max(1, Math.floor(p.count / 160));
        for (let i = 0; i < p.count; i += adim) {
          v.fromBufferAttribute(p, i).applyMatrix4(a.matrixWorld);
          liste.push(v.toArray()); acikNoktalar.push(o ? [v.x + o.x, v.y + o.y, v.z + o.z] : v.toArray());
        }
      }
      noktalar.set(id, liste);
    }
    const s = filmOlcusu(plan, k.harita, noktalar, acikNoktalar, yer.W, yer.H, yer, kamera.fov);
    const merkez = new THREE.Vector3(...s.merkez), r = s.r;
    // süpürme düzlemi: verideki kesit yönü ve kapakların gerçek yeri
    const kn = new THREE.Vector3(...(model.veri.kamera?.kesit?.yon ?? model.veri.kamera?.butun?.yon ?? [0, 0, 1])).normalize();
    const kapak = [], uzanim = [];
    for (const b of k.bilgi.values()) for (const a of b.aglar) {
      const p = a.geometry.attributes.position, adim = Math.max(1, Math.floor(p.count / 80));
      const kesitli = (a.geometry.userData.yuz ?? a.userData.yuz) === 'kesit';
      for (let i = 0; i < p.count; i += adim) { const u = v.fromBufferAttribute(p, i).applyMatrix4(a.matrixWorld).dot(kn); uzanim.push(u); if (kesitli) kapak.push(u); }
    }
    kapak.sort((a, b) => a - b);
    const kesme = { n: kn, bas: Math.max(...uzanim) + 0.1, son: kapak.length ? kapak[Math.floor(kapak.length / 2)] + 0.05 : kn.dot(merkez) };
    olcu = { kesme, anahtar: anahtari(yer), merkez, uzak: s.uzak, r, zoom: s.zoom, acikZoom: s.acikZoom, kaydir: s.kaydir,
      hedef: Object.fromEntries(Object.entries(s.hedef).map(([id, h]) => [id, new THREE.Vector3(...h)])) };
  }
  const anahtari = (y) => [y.W, y.H, y.x0, y.x1, y.y0, y.y1].join();
  const hedefYeri = (ref) => (olcu.hedef[ref.id] ?? olcu.merkez).clone();

  /** T anını sahneye uygular. */
  function uygula(an, yer, ofsAz = 0, ofsEl = 0) {
    if (!olcu || olcu.anahtar !== anahtari(yer)) olc(yer);
    const k = model.canli;
    const d = durumAl(plan, an, olcu);
    sonDurum = d;
    const soluk = d.vurgu ? d.vurguK : 0;
    // görünürlük, açılma, süpürme, vurgu
    const tasiyici = d.vurgu ? (k.harita.get(d.vurgu).tur === 'nokta' ? null : d.vurgu) : null;
    const onAcik = new Set(d.gizle);
    const { n, bas, son } = olcu.kesme;
    const g0 = d.gecisG;
    for (const [id, p] of model.parcalar) for (const [g, liste] of Object.entries(p)) for (const a of liste) {
      a.visible = g === 'tek' || g === d.gorunum || (!!g0 && (g === g0.eski || g === g0.yeni));
      const u = a.material.userData.u;
      if (d.kirp !== null && g !== 'tek') u.uKirp.value.set(n.x, n.y, n.z, bas + (son - bas) * d.kirp);
      else u.uKirp.value.w = 1e6;
      u.uVurgu.value = tasiyici === id ? 0.75 * d.vurguK : 0;
      // gövdede derindeki kas anlatılırken üstündeki katlar erir
      const derinlik = plan.model === 'govdekas' && d.vurgu ? KATMAN[d.vurgu] ?? (/costae|cartilagines|sternum|linea|umbilicus|trapezius/.test(d.vurgu) ? 0 : 4) : 0;
      let solma = plan.model === 'govdekas' && id in KATMAN ? Math.max(katSoyulma(d.acil, KATMAN[id]), KATMAN[id] < derinlik ? 0.93 * d.vurguK : 0) : 0;
      if (onAcik.has(id)) solma = Math.max(solma, d.vurguK);           // durağın önünü kapatan yapı erir
      if (g0 && g !== 'tek') solma = Math.max(solma, g === g0.eski ? g0.p : 1 - g0.p);
      u.uSolma.value = solma;
      if (solma > 0.995 || (/^(diameter|conjugata)-/.test(id) && id !== d.vurgu)) a.visible = false;   // çap çizgisi yalnız kendi durağında
      u.uSolgun.value = tasiyici && tasiyici !== id ? 0.42 * soluk : 0;
    }
    for (const [id, b] of k.bilgi) {
      const o = k.oteleme.get(id), pay = plan.model === 'govdekas' ? katSoyulma(d.acil, KATMAN[id] ?? 9) : d.acil;
      for (const { o: dugum, yer } of b.dugumler) { dugum.position.copy(yer); if (o) dugum.position.addScaledVector(o, pay); }
      for (const a of b.aglar) { const u = a.material.userData.u; u.uKayma.value.set(0, 0, 0); if (o) u.uKayma.value.addScaledVector(o, pay); }
    }
    canliUygula(model, d.T, d.genlik, d.gorunum);
    butunGorunum(model, d.gorunum === 'butun' && plan.ciftGorunum ? 1 : 0);
    // kamera
    const c = d.kamera;
    const hedef = hedefYeri(c.a).lerp(hedefYeri(c.b), c.u);
    const az = c.az + ofsAz, elv = sinirla(c.el + ofsEl, -85 * derece, 85 * derece);
    // projeksiyon güvenli alanın ortasına kayar; yakınlık değişse de hedef orada kalır
    kamera.aspect = yer.W / yer.H; kamera.zoom = c.zoom;
    const kay = (olcu.kaydir[c.a.id] ?? 0) * (1 - c.u) + (olcu.kaydir[c.b.id] ?? 0) * c.u;
    kamera.setViewOffset(yer.W, yer.H, yer.W / 2 - (yer.x0 + yer.x1) / 2, yer.H / 2 - (yer.y0 + yer.y1) / 2 - kay, yer.W, yer.H);
    kamera.near = Math.max(0.5, olcu.uzak - olcu.r * 2); kamera.far = olcu.uzak + olcu.r * 4;
    kamera.position.set(Math.sin(az) * Math.cos(elv), Math.sin(elv), Math.cos(az) * Math.cos(elv)).multiplyScalar(olcu.uzak).add(hedef);
    kamera.lookAt(hedef);
    kamera.updateProjectionMatrix(); kamera.updateMatrixWorld();
    // nokta duraklarında halka
    const y = d.vurgu ? k.harita.get(d.vurgu) : null;
    x.halka(y && d.vurguK > 0.3 ? y : null, kamera);
    parcacikBoyu(model, (yer.H * renderer.getPixelRatio()) / Math.max(1, c.zoom * 0.7));   // yakında taneler devleşmesin
    return d;
  }

  function yaziKoy(d) {
    const z = d.yazi;
    if (z.baslik + z.ust + z.ipucu !== sonBaslik) {
      sonBaslik = z.baslik + z.ust + z.ipucu;
      yaziUst.textContent = z.ust; yaziBaslik.textContent = z.baslik; yaziAlt.textContent = z.alt; yaziIpucu.textContent = z.ipucu;
      for (const b of bolumler.querySelectorAll('button')) b.removeAttribute('aria-current');
      let sec = null; for (const b of bolumler.querySelectorAll('button')) if (Number(b.dataset.t) - 1.4 <= d.T) sec = b;
      sec?.setAttribute('aria-current', 'true');
    }
    cubuk.value = String(d.T);
    sureYazi.textContent = `${saatYaz(d.T)} / ${saatYaz(plan.sure)}`;
  }

  function ciz() {
    if (kayitta || !model || !plan) return false;
    if (!kirli) return false;
    kirli = false;
    const y = yerlesim();
    const d = uygula(T, y, oAz, oEl);
    x.isik(kamera);
    renderer.setViewport(0, 0, y.W, y.H);
    renderer.render(sahne, kamera);
    yaziKoy(d);
    return true;
  }

  // ---- saat ----
  function adim() {
    if (!acik) return;
    const simdi = performance.now();
    const dt = onceki === null ? 0 : Math.min(0.1, (simdi - onceki) / 1000);
    onceki = simdi;
    if (kayitta || !plan) return;
    if (oynuyor && !tut) {
      T = (T + dt * hiz) % plan.sure; kirli = true;
      if (oAz || oEl) { const s = Math.exp(-dt * 3); oAz *= s; oEl *= s; if (Math.abs(oAz) + Math.abs(oEl) < 0.002) oAz = oEl = 0; }
    }
    const gizle = oynuyor && !tut && !bolumAcik && simdi - sonEtkilesim > 2600 && !kumanda.contains(document.activeElement);
    document.body.classList.toggle('filmGizli', gizle);
  }
  const dokunuldu = () => { sonEtkilesim = performance.now(); document.body.classList.remove('filmGizli'); };
  function oynat(deger) {
    oynuyor = deger; onceki = null; dugmeOynat.textContent = deger ? 'Durdur' : 'Oynat'; dokunuldu(); kirli = true;
  }
  function bolumAc(deger) {
    bolumAcik = deger; bolumler.hidden = !deger; dugmeBolum.setAttribute('aria-expanded', String(deger)); dokunuldu(); yerlestir();
  }

  // ---- dokunma ve klavye ----
  tuval.addEventListener('pointerdown', (e) => { if (acik) { tut = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, gorunur: !document.body.classList.contains('filmGizli') }; tuval.setPointerCapture?.(e.pointerId); } });
  tuval.addEventListener('pointermove', (e) => {
    if (!acik) return;
    if (!tut) { if (e.pointerType === 'mouse') dokunuldu(); return; }
    oAz -= (e.clientX - tut.x) * 0.006; oEl += (e.clientY - tut.y) * 0.005; tut.x = e.clientX; tut.y = e.clientY; kirli = true; dokunuldu();
  });
  const birak = (e) => {
    if (!tut) return;
    const tikti = Math.hypot(e.clientX - tut.x0, e.clientY - tut.y0) < 7, gorunurdu = tut.gorunur;
    tut = null; onceki = null;
    if (tikti && gorunurdu && oynuyor) sonEtkilesim = -1e9; else dokunuldu();
  };
  tuval.addEventListener('pointerup', birak);
  tuval.addEventListener('pointercancel', birak);
  addEventListener('keydown', (e) => {
    if (!acik) return;
    dokunuldu();
    if (e.code === 'Space' && !['BUTTON', 'SELECT'].includes(e.target.tagName)) { e.preventDefault(); oynat(!oynuyor); }
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.target !== cubuk && plan) { T = (T + (e.key === 'ArrowLeft' ? -5 : 5) + plan.sure) % plan.sure; kirli = true; }
  });

  // ---- MP4 ----
  function yaziCiz(c, d, W, H, y) {
    const olcek = W / 1920, sol = 64 * olcek, gen = y.sutun - 96 * olcek;
    const f = (b, k = '') => `${k} ${Math.round(b * olcek)}px system-ui, -apple-system, sans-serif`;
    c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    const kir = (metin, font) => {
      c.font = font;
      const satirlar = [''];
      for (const s of String(metin).split(' ')) {
        const aday = satirlar.at(-1) ? `${satirlar.at(-1)} ${s}` : s;
        if (c.measureText(aday).width > gen && satirlar.at(-1)) satirlar.push(s); else satirlar[satirlar.length - 1] = aday;
      }
      return satirlar.filter(Boolean);
    };
    const r = KAYIT[tema()];
    const bloklar = [[d.yazi.baslik, f(62, '600'), r.yazi, 72], [d.yazi.alt, f(32), r.soluk, 44], [d.yazi.ipucu, f(32), r.yazi, 46]]
      .map(([m, font, renk, ara]) => ({ satirlar: m ? kir(m, font) : [], font, renk, ara: ara * olcek }));
    let yy = H - 70 * olcek - bloklar.reduce((a, b) => a + b.satirlar.length * b.ara, 0);
    const g = c.createRadialGradient(0, H, 0, 0, H, y.sutun * 1.35);
    g.addColorStop(0, r.perde[0]); g.addColorStop(0.6, r.perde[1]); g.addColorStop(1, r.perde[2]);
    c.fillStyle = g; c.fillRect(0, 0, y.sutun * 1.4, H);
    for (const b of bloklar) for (const s of b.satirlar) { yy += b.ara; c.font = b.font; c.fillStyle = b.renk; c.fillText(s, sol, yy, gen); }
  }
  function kareCiz(an, c, W, H) {
    const y = yerlesim(W, H, true);
    const d = uygula(an, y);
    x.isik(kamera, true);
    renderer.setViewport(0, 0, W, H);
    renderer.render(sahne, kamera);
    const g = c.createRadialGradient(W * 0.6, H * 0.4, 0, W * 0.6, H * 0.4, W * 0.75);
    const z = KAYIT[tema()].zemin;
    g.addColorStop(0, z[0]); g.addColorStop(0.55, z[1]); g.addColorStop(1, z[2]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.drawImage(renderer.domElement, 0, 0, W, H);
    yaziCiz(c, d, W, H, y);
  }
  // kaydet.js'in deneyeceği kodlayıcılardan biri üst veri (avcC) veriyor mu: vermeyen tarayıcıda dosya bozuk çıkar
  async function mp4Verir() {
    if (!window.VideoEncoder) return false;
    for (const codec of ['avc1.64002a', 'avc1.4d002a', 'avc1.640033', 'avc1.42002a']) {
      const k = { codec, width: 1920, height: 1080, bitrate: 12e6, framerate: 60, avc: { format: 'avc' }, latencyMode: 'quality' };
      if (!(await VideoEncoder.isConfigSupported(k).catch(() => ({}))).supported) continue;
      let veri = false;
      try {
        const e = new VideoEncoder({ output: (p, m) => { if (m?.decoderConfig?.description) veri = true; }, error() {} });
        e.configure(k);
        const c = new OffscreenCanvas(1920, 1080); c.getContext('2d').fillRect(0, 0, 4, 4);
        const f = new VideoFrame(c, { timestamp: 0 }); e.encode(f, { keyFrame: true }); f.close();
        await e.flush(); e.close();
      } catch { veri = false; }
      return veri;                                               // kaydet.js ilk desteklenen kodlayıcıyı kullanır
    }
    return false;
  }
  async function kaydet(sureSn) {
    if (!(await mp4Verir())) {
      bilgi.textContent = 'Bu tarayıcı MP4 için gereken H.264 üst verisini vermiyor; dosya üretilmedi. Güncel Chrome ile deneyin.';
      return { hata: 'h264-ust-veri' };
    }
    const { disaAktar } = await import('./kaydet.js');
    const oran = renderer.getPixelRatio(), oynuyordu = oynuyor;
    oynat(false); kayitta = true; iptal = false; dugmeKayit.textContent = 'Kaydı kes';
    try {
      renderer.setPixelRatio(1); renderer.setSize(1920, 1080, false); olcu = null;
      const s = await disaAktar({ ad: `film-${plan.model}`, sure: sureSn ?? plan.sure, fps: 60, ciz: kareCiz, ilerle: (m) => { bilgi.textContent = m; }, iptal: () => iptal });
      bilgi.textContent = !s ? 'Kayıt kesildi.' : s.olc.startsWith('açılamadı') ? 'İndirilen MP4 açılamadı, o dosyayı kullanmayın. Güncel Chrome ile yeniden deneyin.' : `MP4 hazır: ${s.olc}, ${s.mb} MB`;
      return s;
    } catch (hata) {
      bilgi.textContent = `Kayıt yapılamadı: ${hata.message}`;
      return { hata: hata.message };
    } finally {
      renderer.setPixelRatio(oran); renderer.setSize(innerWidth, innerHeight); olcu = null; kayitta = false; dugmeKayit.textContent = 'MP4 kaydet';
      if (oynuyordu) oynat(true); kirli = true;
    }
  }

  function modelKur() {
    const yeni = x.model();
    if (model && model !== yeni) birakModel();
    model = yeni;
    const k = canliHazirla(THREE, model);
    sahne.add(k.grup);
    plan = planKur(model.veri, new Set(k.bilgi.keys()), x.tamKapsam?.());
    olcu = null; T = 0; oAz = oEl = 0; sonBaslik = '';
    cubuk.max = String(plan.sure);
    bolumler.replaceChildren(...plan.bolumler.map((b) => el('li', {}, el('button', { type: 'button', 'data-t': String(b.t), lang: b.latince ? 'la' : 'tr', onclick: () => { T = b.t + (b.latince ? 0 : 0.01); oAz = oEl = 0; kirli = true; dokunuldu(); if (innerWidth <= 760) bolumAc(false); } }, b.ad))));
    kirli = true;
  }
  function birakModel() {
    if (!model?.canli) return;
    for (const b of model.canli.bilgi.values()) {
      for (const { o, yer } of b.dugumler) o.position.copy(yer);
      for (const a of b.aglar) { const u = a.material.userData.u; u.uKayma.value.set(0, 0, 0); u.uKirp.value.w = 1e6; u.uVurgu.value = 0; u.uSolgun.value = 0; u.uSolma.value = 0; }
    }
    canliSifirla(model);
    sahne.remove(model.canli.grup);
    x.halka(null);
  }

  return {
    get acik() { return acik; },
    ac(baslaT) {
      acik = true; onceki = null; kutu.hidden = false; document.body.classList.add('filmKipi');
      modelKur(); yerlestir();
      T = baslaT ?? 0;
      oynat(baslaT == null && !x.azHareket);
    },
    kapat() {
      if (!acik) return;
      iptal = true; acik = false; oynat(false); bolumAc(false); birakModel(); model = null; plan = null;
      kutu.hidden = true; document.body.classList.remove('filmKipi', 'filmGizli');
      renderer.setViewport(0, 0, innerWidth, innerHeight);
    },
    modelDegisti() { if (acik) { modelKur(); yerlestir(); } },
    boyutla() { if (acik) yerlestir(); },
    adim, ciz,
    // denetim
    git(an) { T = an; kirli = true; },
    oynat,
    get durum() {
      return plan && { sure: plan.sure, t: T, oynuyor, bolumler: plan.bolumler, atlanan: plan.atlanan, durak: plan.duraklar.map((d) => d.id), bolum: sonDurum?.bolum, gorunum: sonDurum?.gorunum,
        kameraUzak: olcu?.uzak, yaricap: olcu?.r, yakinlik: olcu?.zoom, zoom: kamera.zoom, yollar: model?.canli?.yollar.length };
    },
    kaydet,
  };
}
