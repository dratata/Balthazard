# Balthazard

Branş ve tanı seçerek anatomik dönüşümleri ve Balthazard birleşik engel oranını görüntüleyen Türkçe web uygulaması.

## Açılış

`index.html` dosyasını tarayıcıda açın. Temel hesaplama için kurulum veya internet bağlantısı gerekmez. `index.html`, `app.css`, `app-ui.js`, `calculator.js` ve `workspace.js` aynı klasörde bulunmalıdır.

Yerel sunucu ile önizlemek için proje klasöründe:

```powershell
npm start
```

Ardından [yerel uygulamayı](http://127.0.0.1:4173) açın. Oturumlar tarayıcı ve adrese bağlıdır; dosyadan açılan uygulama ile yerel sunucunun kayıtları ayrıdır.

## Kullanım

Kişisel cihazlarda otomatik kayıt başlangıçta açıktır. Ortak bilgisayarda **Otomatik kayıt açık** düğmesinden **Geçici moda geç** seçeneğini kullanın. Açık hesap ekranda kalır ve tarayıcıdaki otomatik kopya silinir. Sayfayı yenilerseniz geçici hesap kaybolur. Bu tercih yeniden açılana kadar geçerlidir. Kayıtlarım arşivine bilerek eklediğiniz hesaplar ve indirdiğiniz dosyalar ayrıca saklanır.

**Oturumu bitir** açık hesabı, taslakları, geri alma geçmişini ve tarayıcının otomatik kaydını temizler. **Yeni hesap** ise önceki hesabı geri alma geçmişinde tutar. Oturumu bitirmek diğer açık sekmelerdeki görüntüyü kapatmaz. Ortak bilgisayarda bu sekmeleri de kapatın.

1. Branşı seçin veya arama alanını kullanın. Arama varsayılan olarak tüm branşları kapsar; Türkçe karakter kullanmadan da arayabilirsiniz.
2. Tanıyı işaretleyin. Taraf gerektiren tanılarda **Sol** veya **Sağ** düğmesini kullanın; seçilen tanının oranı düzenlenebilir.
3. Birleşik oranı ve seçilen tanıların dönüşümlerini kontrol edin. **Geri al / Yinele**, seçimleri ve oran değişikliklerini geri döndürür.
4. Gerekirse **Hasta ve rapor bilgileri** ile **Rapor notu** bölümlerini doldurun. **Yazdır / PDF** ile çıktı alın veya JSON olarak indirip tekrar yükleyin. Rapor yükleme geri alındığında hasta bilgileri de geri döner.

**Oranları gir** sekmesinde bilinen TVE oranları doğrudan girilir: `40; 20; 12,5`. Noktalı virgül, satır sonu ve `+` oranları ayırır; virgül ve nokta ondalık ayırıcıdır. Bir defada en fazla 20 oran eklenebilir. Bir değer hatalıysa bütün giriş reddedilir; kısmi ekleme yapılmaz. Açıklama ve branş isteğe bağlıdır. Bölgesel oranları bu alana TVE gibi girmeyin; aynı kaybı iki giriş yöntemiyle tekrar eklemeyin.

Seçili kaydın yanındaki oran doğrudan düzenlenebilir. Yıldız düğmesi tanıyı **Favoriler** listesine ekler. Bu tercih hasta verisinden ayrı saklanır.

Aramada sözcükleri istediğiniz sırada yazabilirsiniz. Önce tüm sözcükleri tanı adında içeren sonuçlar, ardından açıklama veya kategori eşleşmeleri gösterilir. **Yalnızca tanı adında** seçeneği ikinci grubu gizler. Arama sırasında branş seçerseniz aynı sözcüklerle o branşta arama devam eder. **Aramayı sıfırla** filtreleri temizler ve seçtiğiniz tanıları korur.

**Bu sonucu karşılaştırmaya al**, mevcut hesaplanan oranı bu oturum için referans alır. Değişikliklerin yüzde puan farkı gösterilir; karşılaştırma hasta bilgisi içermez, JSON'a yazılmaz ve sayfa yenilenince kapanır. **Yeni hesap** tanıları, hasta alanlarını ve yaş ekini sıfırlar; **Geri al** ile önceki tam rapor geri getirilebilir.

**65 yaş eki** varsayılan olarak kapalıdır. İşaretlendiğinde kalan kapasitenin %10'u eklenir: %60 → %64. Doğum tarihi varsa yaş, bugüne göre değil rapor tarihine göre hesaplanır; 65 yaş altındaki veya geçersiz/eşleşmeyen tarihlerde ek uygulanmaz. Tarih girilmeden işaretlenmesi kullanıcının 65+ uygunluğunu onaylaması anlamına gelir. Özel alan kuralları ve uygulama uygunluğu sağlık kurulunca değerlendirilmelidir.

Hesaplama adımları, yaş eki, iki ondalık basamakla gösterilen değer ve tam sayıya yuvarlanmış sonuç aynı hesap motorundan üretilir. Anatomik dönüşümlerde mevcut tam sayıya yuvarlama korunmuştur. JSON v2 manuel kayıtları ve yaş seçeneğini içerir; eski v1 raporlar yüklenebilir. Kopyalanan metin taraf bilgisini ve kurul notunu da içerir.

## Kayıtlar, tanı setleri ve çıktı seçenekleri

**Kayıtlarım** içinde aramayı **Hesaplar** veya **Tanı setleri** ile daraltabilirsiniz. Açık hesapta en az bir oran varsa **Açık hesapla karşılaştır** seçeneği iki hesabın TVE oranlarını, yaş eklerini ve aradaki yüzde puan farkını gösterir. Fark, açık hesaptan kayıtlı sonuç çıkarılarak hesaplanır. Kayıtların aynı kişiye ait olup olmadığını uygulama denetlemez.

**Son silmeyi geri al** yalnızca pencere açıkken son silinen kaydı geri getirir. Pencereyi kapattığınızda veya başka bir kayıt sildiğinizde önceki silme işlemi kalıcı olur.

**Kayıtlarım**, bu tarayıcıda en fazla 30 hesap veya tanı seti saklar. Kayıt adıyla arama yapılabilir. Hesap kaydı varsayılan olarak hasta alanlarını, notları ve serbest açıklamaları çıkarır; hesaplanan oranları ve uygulanmış yaş ekini korur. Hasta bilgileri ancak kayıt formundaki ayrı seçenek açıkça işaretlenirse dahil edilir. Kayıt adlarında hasta kimliği kullanmayın. **Hesabı aç** mevcut hesabı değiştirir; **Geri al** önceki hesabın hasta alanlarını ve oranlarını da geri getirir. Kimlikli bir kayıtta boş bırakılan rapor tarihi açılışta doldurulmaz.

**Tanı seti**, tekrar kullanılan katalog tanılarını ve taraflarını saklar. Set eklenirken katalogdaki varsayılan oranlar kullanılır; hastaya göre oranları yeniden kontrol edin. Manuel oranlar, işitme hesapları, hasta bilgileri, notlar ve yaş eki setlere dahil edilmez. Zaten seçili tanılar yeniden eklenmez ve düzenlenmiş oranları değiştirilmez.

**Çıktı ve kayıt seçenekleri** bölümündeki hasta bilgilerini gizleme tercihi PDF, JSON, CSV ve kopyalanan metne uygulanır. Hasta alanları, rapor notu ve manuel açıklamalar çıktılardan çıkarılır; ekrandaki asıl veriler korunur. Gizlenmiş JSON yeniden açıldığında, tarihlerin çıkarılması yaş ekini ve hesap sonucunu değiştirmez.

**Excel için CSV indir**, UTF-8 BOM ve noktalı virgül ayırıcıyla Türkçe karakterleri ve ondalık virgülleri korur. Tanılar, taraflar, TVE dönüşümleri, kalan kapasite, katkı ve sonuç ayrı sütunlardadır. Formül olarak yorumlanabilecek metinler güvenli biçimde dışa aktarılır.

Kayıtlar cihazlar arasında eşitlenmez ve şifrelenmez. Tarayıcı verileri silinirse kaybolur; saklamak istediğiniz hesapları ayrıca JSON olarak indirin. JSON dışa aktarımı açık hesabı içerir, tüm kayıt arşivini içermez. Depolama hatasında mevcut arşivin üzerine yazılmaz ve açık hesap korunur.

## Çevrimdışı ve uygulama olarak kullanım

Yerel sunucuda veya HTTPS üzerinde bir kez açıldığında uygulama dosyaları çevrimdışı kullanım için hazırlanır. Önbellek hazırlandıktan sonra bağlantı kesilse de sayfa yeniden açılabilir. Hasta verisi service worker önbelleğine yazılmaz; mevcut yerel depolama davranışı geçerlidir. Tarayıcı desteklediğinde **Yükle** düğmesi ile ayrı uygulama penceresi kurulabilir. `file://` açılışında service worker ve yükleme özelliği kullanılmaz; doğrudan dosyalarla hesaplama çalışır.

Yeni sürüm beklediğinde **Kaydet ve güncelle** gösterilir. Kayıt başarısızsa sayfa yenilenmez; önce JSON indirilmesi istenir. Uygulama dosyaları değiştirildiğinde `sw.js` içindeki önbellek sürümü artırılmalıdır. Dağıtımda tüm uygulama dosyaları birlikte güncellenmelidir.

**Ctrl+K** aramaya gider. Aramada ok tuşlarıyla tanılar arasında gezilir, **Enter** seçer, **Escape** aramayı temizler. Metin alanları dışında **Ctrl+Z / Ctrl+Y** uygulama işlemlerini geri alır / yineler. Açık yardımcı pencereler **Escape** ile kapanır.

Seçimler ve hasta bilgileri bu tarayıcının yerel depolamasında saklanır. Ortak bilgisayarda hasta bilgileri bölümündeki **Bu hesaptaki hasta bilgilerini silin** düğmesini kullanın; bu işlem açık hesabın rapor notunu ve hasta bilgisi içerebilen geri alma geçmişini de siler. Daha önce hasta bilgileriyle saklanan hesaplar **Kayıtlarım** içinden ayrıca silinmelidir. Yerel depolama kullanılamadığında ekranda kayıt hatası gösterilir; JSON dosyasını indirerek saklayabilirsiniz.

## Hesaplamanın kapsamı

Mevcut tanı kataloğu ve anatomik dönüşüm katsayıları korunmuştur. Bu çalışma klinik tabloların tamamının yeniden doğrulandığı anlamına gelmez. Mevcut işitme tablosunda kapsanmayan bir aralık bulunduğundan bu aralıkta %0 üretmek yerine kaynak doğrulama uyarısı verilir ve sonuç hesaba eklenmez. İşitme aracında sekiz ölçümün tamamı gerekir; ölçüm değişirse eski sonuç geçersizleşir. Hesaplanan yüzde tek başına bağımlılık durumu veya hak sahipliği kararı vermez; nihai değerlendirme sağlık kuruluna aittir. [Erişkinler İçin Engellilik Değerlendirmesi Hakkında Yönetmelik](https://www.aile.gov.tr/eyhgm/mevzuat/ulusal-mevzuat/yonetmelikler/eriskinler-icin-engellilik-degerlendirmesi-hakkinda-yonetmelik/).

## Geliştirme ve kontrol

- `index.html`: tanı verileri, hesaplama, rapor ve temel arayüz.
- `app.css`: masaüstü, mobil, tema ve ek yazdırma stilleri.
- `app-ui.js`: filtreler, güvenli oturum yükleme, temalar, pencere erişilebilirliği ve yazdırma desteği.
- `calculator.js`: bağımsız hesap motoru, oran ayrıştırma ve rapor tarihine göre yaş.
- `workspace.js`: cihaz içi kayıtlar, tanı setleri, çıktı gizliliği ve CSV dışa aktarımı.
- `sw.js`, `manifest.webmanifest`, `icon.svg`: çevrimdışı uygulama dosyaları ve kurulum bilgileri.
- `scripts/serve.cjs`: yalnızca uygulama dosyalarını sunan yerel önizleme sunucusu.
- `docs/RESEARCH.md`: benzer araçların incelemesi, kaynaklar ve özellik kararları.

Hesaplama ve durum doğrulama testleri ek paket gerektirmez:

```powershell
npm test
```

Gerçek tarayıcı testleri için Node.js 18+ ve Playwright gerekir:

```powershell
npm ci
npx playwright install chromium
npm run test:browser
```

Windows'ta standart konumdaki Chrome varsa testler onu kullanır. Farklı bir tarayıcı çalıştırılacaksa `BROWSER_EXECUTABLE` ortam değişkenine çalıştırılabilir dosyanın tam yolunu verin. Testler kendi geçici yerel sunucusunu açar ve ayrı bir tarayıcı oturumu kullanır; mevcut hasta kayıtlarına dokunmaz. Masaüstü/mobil ekran görüntüleri ve örnek PDF, Git'e dahil edilmeyen `test-results/` klasörüne yazılır.
