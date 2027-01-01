# NEXUS Game Space 1.1 — geliştirme kurulumu

Bu ZIP artık temel Expo projesini, Android yerel modülünü ve ekran kaynaklarını birlikte içerir.

## Gereksinimler
- Node.js 22.13 veya üzeri
- Android Studio / Android SDK (yerel APK için)
- Expo hesabı (EAS bulut derlemesi için)

## Kurulum
```bash
npm install
npx expo install --check
```

## Telefonda geliştirme sürümünü çalıştırma
```bash
npx expo run:android
```

NEXUS özel Android modülü kullandığı için Expo Go yeterli değildir; özel bir development build gerekir.

## APK derleme (EAS)
```bash
npx --yes eas-cli@latest build -p android --profile preview
```

EAS ilk kullanımda Expo hesabı ile oturum açılmasını ve proje bağlantısını isteyebilir.

## Önemli Android sınırları
- Android, üçüncü taraf uygulamaların başka uygulamaları zorla kapatmasına veya sistem RAM'ini doğrudan temizlemesine izin vermez. NEXUS yalnızca kendi geçici kaynaklarını bırakır; kalan belleği Android yönetir.
- CPU frekansı ve SoC sıcaklığı bazı telefonlarda üretici tarafından gizlenir. Bu durumda HUD `—` gösterir; pil sıcaklığı varsa ayrıca `PİL` etiketiyle gösterilir.
- Oyun üstü HUD için Android'in “Diğer uygulamaların üzerinde göster” izni gerekir. Kullanıcı izni kendisi verir ve istediğinde uygulama ayarlarından kapatabilir.
- “Özel Alan”, NEXUS içinde ayrı bir oyun koleksiyonudur. Android'in ikinci kullanıcı profili veya güvenli/şifreli bir Private Space değildir. Gerçek kullanıcı profili üretici/Android Ayarları tarafından yönetilir.
- Ekran yenileme hızı isteği cihazın paneli ve üretici yazılımı tarafından reddedilebilir; istenen hız garanti edilmez.
