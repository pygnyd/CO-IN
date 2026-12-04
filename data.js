/*
 * CO-IN yapılandırması
 *
 * users  : Giriş yapabilecek tek kullanıcılar. Şifreler burada SAKLANMAZ; yalnızca
 *          PBKDF2-SHA256 özetleri (salt + hash) durur. Yeni kullanıcı/şifre için
 *          özet üretilmesi gerekir.
 *          team: 'payment' | 'dunning' | 'invoicing' | '' (atanmamış). Kullanıcı ekibini
 *          kendisi de Profil & Ayarlar'dan seçebilir (yalnızca kendi cihazında).
 *
 * duty   : Belirli günlerin nöbetçileri. Örnek:
 *            '2026-12-07': ['Ad Soyad', 'Ad Soyad'],
 * dutyRotation : Tarihi tanımlı olmayan iş günlerinde sırayla dönen nöbet grupları. Örnek:
 *            ['Ad Soyad', 'Ad Soyad'],
 *            ['Ad Soyad', 'Ad Soyad'],
 *          İkisi de boşsa nöbet listesi "henüz tanımlanmadı" olarak görünür.
 */
window.COIN_CONFIG = {
  iterations: 150000,
  users: [
    { id: 'u01', name: 'Murat Burhanoglu', team: '', salt: 'c7c532dc4437cd5f1f148a291d4e9826', hash: 'ac399ddbbdc5c54bace6551ddc3e1e0cfbcbccb9090a9159d6e5e81109960d92' },
    { id: 'u02', name: 'Burçin Kadıoğlu', team: '', salt: '10deea64fcb0881f385474b4a43e3076', hash: 'b48d830f0d8db6a0124a6a19cb2d4cb0ac35167ca3ce573ec9d276aedeb297b4' },
    { id: 'u03', name: 'Salim Onurbilen', team: '', salt: '9edfbb3edf964f0d0fd619f71e7f76ae', hash: '1f27c2a77d46c8f289f90b41b35f49fb1bfe71b77cdbe08b1908ba1f622491fd' },
    { id: 'u04', name: 'Rıfatcan Barka', team: '', salt: '0e69f126f5a63a2419b91fe2a297b0ac', hash: '6bde410df0b97b2a98ae9badecfa27431ae9a4016d57e9ee0faf8f882a9dcc65' },
    { id: 'u05', name: 'Cihan Yüksel', team: '', salt: '2c94e76275804c47a9f5213d4973b650', hash: 'cd16489599980c5a5e557126af1bb4654cef92e37e53c2ace81ef0dfcef3138e' },
    { id: 'u06', name: 'Alaz Artun', team: '', salt: 'eb8b3aed4c7d5b976a9ceefdfe5ec9e5', hash: '5b15db59e5cb0fca50f4b6e2dc81eb01f12b05e6613ae96be2add48bc420af26' },
    { id: 'u07', name: 'Alpaslan Makbuloğlu', team: '', salt: 'e33390cc1a6af08de491c6e95d4e05a0', hash: 'a6fe4c40795aea4470343fdaf7bf0a2ec670704b132721832c2e886c459fed91' },
    { id: 'u08', name: 'Betül Coşgun', team: '', salt: '0f3e57cd69e3e5dddeb4cfbaa816f5cd', hash: '097e4d001de656b5efac26503d16d8a08ced8de78dfb5bef5185358d4ac9814e' },
    { id: 'u09', name: 'Eray Altunbaş', team: '', salt: '849c8d09f1f465797651a92ff3e88e56', hash: '54d68da8af90452ff514f15726178798a1a7150df67338594aca55e93a8e5191' },
    { id: 'u10', name: 'Güney Dalgalı', team: '', salt: '6523bc5c36d728c3160922eeaca99237', hash: '5a781f619e3b8c67a7fbbb83263a0ad5471627c098877012c1b59076226c559f' },
    { id: 'u11', name: 'Hakan Duygu', team: '', salt: '21837cf9993c62e33bc7e9463ed1f2ec', hash: 'fa5ae5978b8efb23b3ee983971506596eb7b6120d02d2356cc7ad19365bec5b2' },
    { id: 'u12', name: 'Zeynep Yavaş', team: '', salt: 'aef144b5bb44907f824c525f7dda974f', hash: 'eb93c7202dc98ee9e66cbe3cf25645d315ed3bfcc3685685c69781234b2fa6db' },
    { id: 'u13', name: 'Çağla Alpazar', team: '', salt: 'c1961315d024b117dc523fc1c2188537', hash: 'f886af9bde32edc6846c1b3cb31989c2985884d3f8d737d91070e48be093709d' },
    { id: 'u14', name: 'Ergüç Demir', team: '', salt: '27b077cebe5293ab1639bd1e162015de', hash: 'c9dc92b1a1fe6ac85380e16efdebe13ab9b4a59e1eddc2b99a2a9f56ed2a6800' },
    { id: 'u15', name: 'Gülcan Eyibil', team: '', salt: '86519242507a8018cd18251b1eb9bbcb', hash: '89bd5c90739646a859af6a41b718f6015619daa930d54ddab71e80ac97ccb66b' },
    { id: 'u16', name: 'Murat Kızıltepe', team: '', salt: '04c869700394de2f26fc2771b0d8f183', hash: '7a310f62d9946030b41e5b3399d9b42589eab72d994174cb27383ee3cf974317' },
  ],
  duty: {
  },
  dutyRotation: [
  ],
};
