# Benzer araç incelemesi ve geliştirme kararları

## Ortak cihazda kullanım

[Calculator.net](https://www.calculator.net/about-us.html) hesap ve kayıt silme seçeneklerini açıklıyor. [Epic Share Everywhere](https://shareeverywhere.epic.com/faq) paylaşılan bilgilerin görüntülenmesini oturum süresiyle sınırlıyor. Bu iki yaklaşımdan hareketle açık hesap ve kalıcı arşiv ayrı tutuldu. Geçici mod otomatik kaydı kapatır. Oturum bitirme onay gerektirir ve önceki hesaba geri dönmeyi engeller. Uygulamada kimlik doğrulama veya cihaz erişim kilidi bulunmaz.

İnceleme tarihi: 25 Ekim 2026. Sayfa metinleri ve form alanları incelendi; dış sitelerin hesap motorları uçtan uca test edilmedi. Harici kod veya tanı verisi kopyalanmadı.

| Kaynak | Görülen özellik | Uygulamaya katkısı |
| --- | --- | --- |
| [Engelliler.net.tr Balthazard](https://engelliler.net.tr/hesaplama/balthazard) | Branş bazında doğrudan oran girişi, yaş seçeneği, işlem örnekleri | TVE oranlarını tanı aramadan girme; yaş ekini ayrı gösterme |
| [Şehit Gazi Sen Eğitim](https://www.sehitgazisenegitim.org.tr/sayfa/1018/engelllilik-orani-hesaplama) | Çok sayıda sistem/branş için oran alanları | Manuel kayıtlarda isteğe bağlı branş etiketi |
| [Handan Sayan Özgül Balthazard aracı](https://handansayanozgul.av.tr/balthazard-hesaplama-tablosu-nedir/) | Çoklu oran girişi; rapor kapsamı ve formülün sınırlarının açıklanması | Birlikte oran yapıştırma ve hesaplama kapsamını görünür tutma |

İlk iki araçtaki doğrudan giriş yaklaşımı, mevcut tanı kataloğuna alternatif bir giriş sekmesi olarak uygulandı. Otomatik hak sahipliği veya bağımlılık kararı eklenmedi.

Yaş eki ve temel formül için esas kaynak [Bakanlığın yayımladığı Erişkinler İçin Engellilik Değerlendirmesi Hakkında Yönetmelik](https://www.aile.gov.tr/eyhgm/mevzuat/ulusal-mevzuat/yonetmelikler/eriskinler-icin-engellilik-degerlendirmesi-hakkinda-yonetmelik/) oldu. Madde 10/4'teki 65+ eki kalan kapasite üzerinden uygulanır; varsayılan olarak kapalıdır ve rapor tarihiyle ilişkilidir. Rakip sitelerdeki yorumlar ayrıca doğrulanmış klinik/hukuki kurallar olarak aktarılmadı.

Mevcut uygulamanın incelemesinden çıkan ek ihtiyaçlar: seçili oranı yerinde düzenleme, sık kullanılan tanılara erişim, iki hesap arasında farkı görme, geri alınabilir yeni hesap, ondalık hassasiyetin açıklanması, çıktıların tutarlılığı ve çevrimdışı yeniden açılış. Bu özellikler eklendi; hesap motoru test edilebilir ayrı bir dosyaya taşındı.

Klinik katalog yeniden kaynak taramasından geçirilmedi. İşitme tablosundaki boş aralıkta sıfır sonuç üretimi durduruldu; aralık için kaynak doğrulaması gerektiren uyarı ve eklemeyi engelleme uygulandı.

## 28 Ekim 2026: kayıt ve tekrar kullanım akışı

[Sisoft'un 2019 tarihli Özürlü Sağlık Kurulu Raporu ürün kılavuzu](https://www.sisoft.com.tr/tr/imgyayinlar/kitaplar/ozurlu_saglik_kurulu_raporu.pdf), rapor formu akışını ve tekrar kullanılabilen açıklama şablonlarını gösteriyor. Bu eski kılavuz, ürünün güncel sürümünün veya tüm özelliklerinin doğrulaması olarak değerlendirilmedi. [Handan Sayan Özgül aracındaki](https://handansayanozgul.av.tr/balthazard-hesaplama-tablosu-nedir/) doğrudan oran girişi yaklaşımı da tekrar incelendi.

Kılavuzdaki rapor ve şablon yaklaşımı, uygulamanın mevcut kullanımında eksik kalan iki akışa uyarlandı: hesapları dosya aramadan yeniden açmak ve sık kullanılan katalog tanılarını set olarak eklemek. Bunlar cihaz içi **Kayıtlarım** penceresinde birleştirildi. Tanı setleri hastaya özel oranları taşımadan katalog varsayılanlarıyla çalışır; mevcut seçimlerin oranlarını değiştirmez.

Ek iyileştirmeler: hasta bilgilerini varsayılan olarak kayda almama, çıktılarda hasta alanlarını ve serbest açıklamaları çıkarma, Excel için ayrıntılı CSV, arşivde arama, geri alınabilen kayıt açma ve depolama hatasında mevcut veriyi koruma. Gizlenmiş kayıtlar gerçek anonimlik garantisi olarak sunulmaz; tanı ve oranlar da hassas veri olabilir. Harici sunucuya kayıt veya cihazlar arası eşitleme eklenmedi. Klinik katalog ve katsayılar değiştirilmedi.

## 13 Aralık 2026 — Kayıtları karşılaştırma ve kurtarma

[MyChart](https://www.mychart.org/l/en-us/help/download-results/) geçmiş test sonuçlarını karşılaştırma imkânı sunuyor. Burada kullanıcı açık hesapla karşılaştıracağı kaydı kendisi seçer. [Google Keep](https://support.google.com/keep/answer/6262765?co=GENIE.Platform%3DAndroid) silinen notları kurtarmaya izin veriyor. Bu uygulamada silinen sağlık verisinin ikinci bir kalıcı kopyasını oluşturmamak için yalnızca pencere açıkken son silme geri alınabilir.

## Senaryo önizlemesi

[VA birleşik oran hesaplayıcısındaki](https://www.va.gov/disability/about-disability-ratings/) çoklu oran girişi incelendi. Uygulamadaki mevcut hesap motoru ve yuvarlama yöntemi korundu. Manuel girişte ekleme öncesi sonuç gösterilir. **Oran değişirse ne olur?** bölümünde bir kaydı geçici olarak dışarıda bırakabilir ve ek TVE oranları deneyebilirsiniz. Deneme kayıt veya rapora aktarılmaz. Hesap yeniden hesaplandığında deneme temizlenir.
