PROPOSAL  
# Perancangan BINUS Sports Facility Booking System: Sistem Reservasi Fasilitas Olahraga Terpusat di BINUS @Malang

Disusun Oleh:  
1. Ivriel Dei Gratia Gunawan – 3002801026  
2. Jason Duncan Happy – 3002783704  
3. Michael Orlean Wahyudi – 3002747554  
4. Maharasthra Rafli Zakaria Irawan – 3002836093  
Program Studi Computer Science  
School of Computer Science  
Universitas Bina Nusantara  
2026  

---

## 2. Executive Summary

BINUS Sports Facility Booking System merupakan sistem reservasi digital yang diusulkan untuk meningkatkan pengelolaan fasilitas olahraga di BINUS @Malang. Sistem ini mencakup empat fasilitas olahraga, yaitu Basketball Court, Futsal Court, Volleyball Court, dan Badminton Court, yang beroperasi setiap hari pukul 06.00–19.00. Saat ini, proses reservasi masih dilakukan secara manual melalui formulir kertas dan aplikasi perpesanan. Kondisi tersebut sering menyebabkan bentrok jadwal, pemesanan ganda, serta kesulitan dalam memantau ketersediaan fasilitas.

Sistem yang diusulkan bertujuan menyediakan platform terpusat yang memungkinkan mahasiswa, dosen, dan staf terdaftar untuk masuk ke sistem, memeriksa ketersediaan lapangan, melakukan pemesanan, membatalkan reservasi, serta melihat riwayat pemesanan. Selain itu, administrator dapat mengelola fasilitas, memperbarui jadwal operasional, mengelola data reservasi, serta menghasilkan laporan reservasi harian dan laporan utilisasi bulanan. Sistem juga dilengkapi fitur keamanan seperti enkripsi data, autentikasi dua faktor (2FA), integrasi Passkey, CAPTCHA, dan batas waktu sesi login selama 24 jam. Sistem dirancang untuk mendukung hingga 300 pengguna aktif serta dapat diakses melalui browser perangkat mobile.

Berdasarkan Workplan yang telah direvisi setelah tahap analisis, proyek ini diperkirakan membutuhkan waktu 71 hari atau 15 minggu, yang mencakup tahap Planning, Analysis, Design, dan Implementation. Hasil analisis kelayakan menunjukkan bahwa proyek ini layak secara teknis, ekonomi, dan organisasi. Meskipun terdapat penambahan waktu dan kebutuhan sumber daya untuk memenuhi aspek keamanan, keandalan sistem, serta penyesuaian pengguna, berbagai tantangan tersebut telah memiliki strategi mitigasi yang direncanakan.

Secara keseluruhan, BINUS Sports Facility Booking System diharapkan dapat mengurangi beban kerja administratif, mencegah bentrok jadwal pemesanan, meningkatkan efisiensi proses reservasi, serta memberikan transparansi dalam pengelolaan fasilitas olahraga. Oleh karena itu, proyek ini direkomendasikan untuk dilanjutkan ke tahap Design (Perancangan).

---

## 3. System Request

Berikut ini merupakan System Request perancangan model sistem.

| Komponen | Keterangan |
| --- | --- |
| Project Name | BINUS Sports Facility Booking System |
| Project Sponsor | Manajemen BINUS @Malang (BINUS Management Team & Facility Manager) |
| Target Stakeholders | Mahasiswa (Students), Dosen (Lecturers), Staf (Staff), Sports Facility Administrator, Facility Manager, System Admin, dan BINUS Management Team |
| Document Status | Revisi Pasca-Analisis (Revised System Request) |

### 3.1 Business Need

BINUS @Malang mengembangkan Sports and Multipurpose Hall baru yang mencakup Basketball Court, Futsal Court, Volleyball Court, dan Badminton Court dengan jam operasional setiap hari pukul 06:00 AM hingga 07:00 PM. Saat ini, proses reservasi masih dilakukan secara manual melalui formulir kertas (paper forms) dan aplikasi perpesanan (messaging applications). Metode manual ini sering menyebabkan bentrok jadwal (scheduling conflicts), pemesanan ganda (duplicate bookings), dan kesulitan dalam melacak ketersediaan fasilitas. Maka dari itu dibutuhkan sistem pemesanan digital terpusat agar pengguna yang berwenang dapat memeriksa ketersediaan, memesan lapangan, membatalkan reservasi, serta mengelola jadwal secara efisien.

### 3.2 Business Requirements

Berdasarkan aturan bisnis dan hasil analisis kebutuhan fungsional, sistem yang diusulkan harus mampu menjalankan kapabilitas berikut:

- Registrasi dan Autentikasi Pengguna: Membatasi akses dan reservasi hanya bagi mahasiswa, dosen, dan staf yang terdaftar menggunakan kredensial valid (seperti BINUS ID atau login akun Microsoft).
- Pengecekan Ketersediaan Fasilitas: Menampilkan daftar lapangan yang tersedia maupun yang sudah dipesan berdasarkan tanggal pilihan pada rentang jam operasional 06:00 AM – 07:00 PM dengan interval 1 jam.
- Pemesanan Lapangan dan Pencegahan Konflik: Memproses pemesanan dalam slot waktu 1 jam, menolak permintaan apabila lapangan sudah dipesan pengguna lain pada tanggal dan slot yang sama, serta membatasi satu pengguna hanya dapat memesan satu fasilitas pada slot waktu yang sama.
- Konfirmasi dan Riwayat Pemesanan: Menampilkan rincian konfirmasi lapangan, tanggal, dan waktu sebelum pengguna menyetujui pesanan, serta menyediakan akses riwayat pemesanan masa lalu maupun yang akan datang.
- Pembatalan dan Pembaruan Otomatis: Mengizinkan pengguna membatalkan pesanannya sendiri sebelum waktu bermain dimulai, sekaligus memperbarui status ketersediaan lapangan secara otomatis setiap kali terjadi pemesanan atau pembatalan.
- Manajemen Fasilitas dan Catatan Reservasi (Administrator): Memungkinkan Administrator menambah, mengubah, dan menonaktifkan fasilitas, mengatur jadwal operasional, serta melihat, mengubah, atau membatalkan catatan pemesanan dengan kewajiban mencantumkan alasan perubahan atau pembatalan.
- Pembuatan Laporan: Menghasilkan laporan reservasi harian dan laporan utilisasi bulanan untuk kebutuhan evaluasi manajemen.

### 3.3 Business Value

- Tangible Value (Manfaat Terukur):
  - Menghilangkan penggunaan formulir kertas dalam proses reservasi sehingga menekan biaya administrasi dan pencetakan.
  - Mengeliminasi kesalahan pencatatan, pemesanan ganda, dan bentrok jadwal.
  - Mempercepat proses pemesanan bagi pengguna baru agar dapat diselesaikan dalam 5 langkah atau kurang serta mengotomatisasi penyusunan laporan harian dan bulanan.
- Intangible Value (Manfaat Tidak Terukur):
  - Meningkatkan kemudahan dan transparansi pelacakan ketersediaan lapangan olahraga bagi mahasiswa, dosen, dan staf.
  - Meringankan beban kerja administratif Sports Facility Administrator dalam mengelola jadwal dan data reservasi.
  - Mendukung Facility Manager dan manajemen BINUS dalam mengevaluasi tingkat pemanfaatan fasilitas olahraga melalui data yang akurat.

### 3.4 Special Issues or Constraints

- Batasan Aturan Operasional: Seluruh reservasi wajib berada dalam jam operasional 06:00 AM – 07:00 PM dengan durasi tepat 1 jam per slot, dan pembatalan tidak dapat dilakukan setelah waktu bermain dimulai.
- Keamanan dan Kontrol Akses: Sistem wajib menerapkan enkripsi data pengguna, autentikasi dua faktor (2FA), integrasi Passkey, rate limiting dengan CAPTCHA untuk mencegah bot, serta batas sesi login selama 24 jam. Hak akses harus dipisahkan secara tegas antara pengguna biasa dan Administrator.
- Keandalan dan Ketersediaan: Sistem harus mencegah kehilangan atau duplikasi data saat terjadi permintaan pemesanan secara bersamaan, tersedia secara optimal terutama pada jam 06:00 – 19:00 di luar waktu pemeliharaan, serta menjalankan pencadangan data harian.
- Kinerja, Kegunaan, dan Pemeliharaan: Sistem dirancang mendukung hingga 300 pengguna aktif, kompatibel dengan mobile BINUS MAYA dengan pesan kesalahan yang jelas, serta mendukung pembaruan daftar lapangan dan jam operasional.

---

## 4. Workplan

**Tabel berikut menyajikan rencana kerja awal (original workplan) yang telah direvisi setelah fase analisis diselesaikan. Kolom Estimasi Awal dibandingkan dengan Durasi Revisi / Aktual untuk memperlihatkan penyesuaian jadwal akibat bertambahnya rincian kebutuhan keamanan, keandalan, dan pemeliharaan sistem.**

**Tabel Rencana Kerja Proyek**

| ID | Fase & Aktivitas | Penanggung Jawab (Role) | Estimasi Awal | Durasi Revisi / Aktual | Jadwal | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1.0 | Fase Planning (Perencanaan) | — | 10 Hari | 10 Hari | Minggu 1–2 | Completed |
| 1.1 | Penyusunan Initial System Request (identifikasi masalah reservasi manual & ruang lingkup 4 lapangan olahraga) | Project Manager & System Analyst | 3 Hari | 3 Hari | Minggu 1 | Completed |
| 1.2 | Penyusunan Initial Workplan dan pembagian tugas tim | Project Manager | 2 Hari | 2 Hari | Minggu 1 | Completed |
| 1.3 | Penyusunan Initial Feasibility Analysis | System Analyst | 5 Hari | 5 Hari | Minggu 2 | Completed |
| 2.0 | Fase Analysis (Analisis) | — | 18 Hari | 20 Hari | Minggu 3–6 | Completed |
| 2.1 | Requirement Elicitation (penyebaran kuesioner validasi kebutuhan pengguna, analisis dokumen spesifikasi & sistem berjalan) & identifikasi stakeholders | System Analyst | 4 Hari | 5 Hari | Minggu 3 | Completed |
| 2.2 | Penyusunan Functional Requirements (FR-01 s.d. FR-12) dan Non-Functional Requirements | System Analyst | 3 Hari | 4 Hari | Minggu 4 | Completed |
| 2.3 | Analisis kebutuhan program (Tabel IPO untuk 7 proses inti), perancangan Pseudocode (5 proses inti), dan Flowchart sistem | System Analyst | 5 Hari | 5 Hari | Minggu 4–5 | Completed |
| 2.4 | Perancangan model UML lengkap: Functional Model (Use Case, Activity), Structural Models (CRC Cards, Class, Object), dan Behavioral Models (Sequence, Communication, State Machine, CRUDE Matrix) | System Analyst | 4 Hari | 4 Hari | Minggu 5–6 | Completed |
| 2.5 | Revisi System Request, Workplan, Feasibility Analysis, dan penyusunan System Proposal | Project Manager & System Analyst | 2 Hari | 2 Hari | Minggu 6 | Completed |
| 3.0 | Fase Design (Perancangan) | — | 12 Hari | 16 Hari | Minggu 7–10 | Open |
| 3.1 | Perancangan arsitektur sistem dan modul keamanan (enkripsi data, 2FA, Passkey, rate limiting, CAPTCHA, session expiry 24 jam) | System Architect | 4 Hari | 6 Hari | Minggu 7–8 | Open |
| 3.2 | Perancangan skema basis data (User, SportsFacility, Schedule, Booking, dan Report) | Database Designer | 4 Hari | 4 Hari | Minggu 8 | Open |
| 3.3 | Perancangan antarmuka (UI/UX): kompatibilitas mobile browser, alur booking maksimal 5 langkah, login akun Microsoft, dan panel in-web CRUD admin | UI/UX Designer | 4 Hari | 6 Hari | Minggu 9–10 | Open |
| 4.0 | Fase Implementation (Implementasi) | — | 20 Hari | 25 Hari | Minggu 11–15 | Open |
| 4.1 | Pengembangan modul pengguna (registrasi, autentikasi, cek ketersediaan slot 1 jam, pemesanan anti-konflik, konfirmasi, pembatalan, dan riwayat) | Web Developer | 8 Hari | 9 Hari | Minggu 11–12 | Open |
| 4.2 | Pengembangan modul Administrator (in-web CRUD fasilitas & jadwal, manajemen booking dengan alasan wajib, generator laporan harian & bulanan) | Web Developer | 5 Hari | 6 Hari | Minggu 12–13 | Open |
| 4.3 | Pengujian sistem (Testing & QA): validasi 9 business rules, uji permintaan bersamaan (simultaneous requests), dan uji beban 300 pengguna aktif | QA Tester | 4 Hari | 6 Hari | Minggu 14 | Open |
| 4.4 | Deployment, konfigurasi daily backup, dokumentasi, dan pelatihan bagi Sports Facility Administrator serta Facility Manager | Project Manager & Developer | 3 Hari | 4 Hari | Minggu 15 | Open |
| Total | Total Durasi Proyek | - | 60 Hari | 71 Hari | Minggu 1–15 | - |

---

## 5. Feasibility Analysis

### 5.1 Technical Feasibility (Kelayakan Teknis)

Analisis kelayakan teknis ini merupakan versi revisi pasca-analisis (revised technical feasibility) yang disusun berdasarkan temuan 12 Functional Requirements, 6 kategori Non-Functional Requirements, serta penyesuaian jadwal kerja (Workplan) menjadi 71 hari (15 minggu). Evaluasi dilakukan terhadap empat faktor utama untuk menilai apakah sistem BINUS Sports Facility Booking System dapat dibangun secara realistis beserta tingkat risiko teknisnya.

- Familiarity with Application (Tingkat Risiko: Rendah)
Risiko teknis pada aspek pemahaman domain bisnis tergolong rendah dan tetap stabil pasca-analisis. Tim telah memetakan secara menyeluruh kebutuhan bisnis (business needs), nilai bisnis (business value), serta 9 aturan bisnis utama reservasi 4 fasilitas olahraga BINUS @Malang ke dalam 7 proses inti (IPO) dan 12 Functional Requirements. Pemahaman ini juga diperkuat oleh hasil survei kuesioner validasi kebutuhan (requirement elicitation) terhadap 16 responden mahasiswa BINUS @Malang pada fase analisis (lihat bagian Appendices), mengingat alur pemesanan jadwal secara umum sudah familier di lingkungan BINUS. Sebagai langkah mitigasi terhadap potensi perubahan aturan operasional, tim tetap melakukan validasi spesifikasi bersama Facility Manager sebelum memasuki tahap implementasi.
- Familiarity with Technology (Tingkat Risiko: Rendah -> Sedang)
Pada tahap perencanaan awal, sistem diperkirakan hanya membutuhkan teknologi aplikasi web CRUD reservasi standar sehingga risikonya dinilai rendah. Namun, hasil fase analisis (Non-Functional Requirements) memunculkan kebutuhan teknis yang lebih kompleks, mencakup penerapan keamanan berlapis (enkripsi data, 2FA, Passkey, rate limiting, CAPTCHA, dan session expiry 24 jam), pengendalian simultaneous requests (concurrency control) untuk mencegah duplikasi pemesanan pada slot yang sama, mekanisme daily backup otomatis, serta panel in-web CRUD agar admin dapat mengelola data tanpa menyentuh kode. Oleh karena itu, risiko teknologi direvisi menjadi sedang. Meskipun demikian, seluruh teknologi tersebut telah matang dan umum digunakan pada arsitektur web modern, serta risikonya telah dimitigasi melalui revisi Workplan berupa penambahan durasi Desain Keamanan (+2 hari) dan Testing & QA (+2 hari).
- Project Size (Tingkat Risiko: Rendah -> Rendah-Sedang)
Ukuran proyek tergolong skala kecil hingga menengah dengan cakupan 4 fasilitas olahraga, 7 proses inti (12 Functional Requirements: FR-01 s.d. FR-12), dan 6 kategori Non-Functional Requirements, yang dirancang melayani hingga 300 pengguna aktif (students, lecturers, staff, dan Admin). Pasca-analisis, estimasi durasi pengerjaan direvisi dari 60 hari menjadi 71 hari (15 minggu), atau bertambah 11 hari pada tahap analisis, desain keamanan/UI, pengembangan, dan QA. Kenaikan cakupan dan durasi ini menggeser risiko ukuran proyek dari rendah menjadi rendah–sedang. Untuk menjaga agar tidak terjadi scope creep, tim memitigasinya dengan mengunci ruang lingkup pada 12 FR prioritas serta memantau jadwal secara berkala mengacu pada Workplan revisi.
- Compatibility (Tingkat Risiko: Rendah -> Sedang)
Sistem dirancang agar selaras dengan infrastruktur digital BINUS yang sudah berjalan, khususnya melalui dukungan autentikasi menggunakan BINUS ID / akun Microsoft (Single Sign-On) serta akses responsif melalui web browser, mobile browser, maupun tautan ekosistem mobile BINUSMAYA. Meskipun pendekatan ini memudahkan pengguna karena tidak perlu membuat kredensial baru, implementasinya tetap memiliki ketergantungan terhadap konfigurasi Microsoft Authentication dari tim IT BINUS serta penyesuaian antarmuka responsif di berbagai perangkat. Oleh sebab itu, risiko kompatibilitas direvisi menjadi sedang dan dimitigasi melalui koordinasi izin integrasi autentikasi sejak awal fase desain, penambahan durasi desain UI/UX di Workplan (dari 4 hari menjadi 6 hari), serta pengujian lintas perangkat (cross-device testing).

**Tabel Ringkasan Risiko Kelayakan Teknis**

| Faktor Teknis | Risiko Awal (Planning) | Risiko Revisi (Post-Analysis) | Strategi Mitigasi |
| --- | --- | --- | --- |
| Familiarity with Application | Rendah | Rendah | Validasi berkala atas 9 aturan bisnis bersama Facility Manager dengan dukungan data hasil kuesioner validasi pengguna. |
| Familiarity with Technology | Rendah | Sedang | Menggunakan standar teknologi web yang matang serta menambah durasi Desain Keamanan (+2 hari) dan Testing & QA (+2 hari) di Workplan. |
| Project Size | Rendah | Rendah–Sedang | Menerapkan scope freeze pada 12 FR inti dan memantau progres berdasarkan Workplan revisi 71 hari (15 minggu). |
| Compatibility | Rendah | Sedang | Koordinasi awal konfigurasi Microsoft Authentication dengan tim IT BINUS, penambahan durasi desain UI/UX (+2 hari), dan cross-device testing. |

Kesimpulan Kelayakan Teknis: Meskipun terdapat peningkatan kompleksitas pada aspek keamanan, concurrency control, dan integrasi autentikasi pasca-analisis, seluruh risiko berada pada tingkat rendah hingga sedang dan telah memiliki mitigasi jadwal yang terukur di Workplan. Dengan demikian, proyek ini dinyatakan Layak secara Teknis (Technically Feasible).

### 5.2 Economic Feasibility (Kelayakan Ekonomi)

Analisis kelayakan ekonomi ini merupakan versi revisi pasca-analisis (revised economic feasibility) yang mengevaluasi perbandingan antara komponen biaya dan manfaat sistem BINUS Sports Facility Booking System secara terstruktur. Penilaian ini turut memperhitungkan dampak penyesuaian jadwal kerja (Workplan) dari 60 hari menjadi 71 hari (+11 hari) serta penambahan spesifikasi Non-Functional Requirements yang ditemukan pada fase analisis.

- Development Costs (Biaya Pengembangan — One-Time Costs)
Biaya pengembangan mencakup seluruh alokasi sumber daya dan tenaga kerja sekali keluar sejak fase perencanaan hingga peluncuran sistem (go-live), yang melibatkan seluruh peran dalam tim proyek (Project Manager, System Analyst, System Architect, Database Designer, UI/UX Designer, Web Developer, dan QA Tester). Selain pengembangan 12 Functional Requirements dan 5 skema basis data, komponen biaya ini juga mencakup implementasi modul keamanan berlapis (enkripsi data, 2FA, Passkey, rate limiting, CAPTCHA, session expiry 24 jam), pengujian simultaneous requests dan beban 300 pengguna aktif, konfigurasi deployment serta daily backup awal, dokumentasi, hingga pelatihan bagi Sports Facility Administrator dan Facility Manager pada Minggu 15. Pasca-analisis, penambahan total durasi proyek di Workplan dari 60 hari menjadi 71 hari (+11 hari) menyebabkan estimasi biaya pengembangan awal meningkat secara moderat, namun masih tergolong wajar dan proporsional dibandingkan kompleksitas masalah yang diselesaikan.
- Operational Costs (Biaya Operasional — Ongoing Costs)
Biaya operasional merupakan pengeluaran rutin pasca-implementasi yang terdiri dari penyewaan infrastruktur hosting/server dan basis data (disesuaikan untuk kapasitas 300 pengguna aktif dengan ketersediaan optimal pukul 06:00–19:00), biaya penyimpanan (storage) untuk mekanisme daily backup otomatis, serta biaya layanan pendukung keamanan apabila dibutuhkan di luar kuota gratis atau lisensi kampus (seperti sertifikat SSL, layanan 2FA, atau kuota CAPTCHA). Pasca-analisis, kebutuhan daily backup dan keandalan jam operasional memang menambah komponen biaya infrastruktur rutin secara ringan. Meski demikian, biaya pemeliharaan berkala (ongoing maintenance) jangka panjang justru dapat ditekan secara signifikan berkat fitur in-web CRUD pada NFR Maintainability, sehingga Administrator dapat memperbarui daftar lapangan maupun jam operasional secara mandiri tanpa perlu mengeluarkan biaya developer untuk modifikasi kode, kecuali untuk security patches dan pemeliharaan teknis berkala.
- Tangible Benefits (Manfaat Terukur)
Penerapan sistem menghasilkan dampak ekonomi dan efisiensi operasional yang dapat diukur secara langsung. Pertama, penghapusan formulir kertas (paper forms) memangkas biaya rutin pencetakan, pengadaan alat tulis kantor (ATK), dan penyimpanan arsip fisik. Kedua, mekanisme validasi otomatis anti-konflik (FR-04, FR-05) serta pembaruan ketersediaan real-time (FR-07) mengeliminasi kesalahan pencatatan, pemesanan ganda (duplicate bookings), dan bentrok jadwal. Ketiga, sistem menghemat waktu layanan dan jam kerja secara signifikan: pengguna baru dapat menyelesaikan reservasi dalam maksimal 5 langkah, pengelolaan fasilitas dan jadwal oleh Administrator terpusat dalam satu aplikasi in-web CRUD tanpa kerja ganda, serta pembuatan laporan reservasi harian dan utilisasi bulanan (FR-11) berjalan otomatis menggantikan proses rekapitulasi manual.
- Intangible Benefits (Manfaat Tidak Terukur)
Selain efisiensi yang dapat diukur, sistem juga memberikan nilai tambah strategis bagi kualitas layanan kampus. Kehadiran sistem reservasi terpusat yang selaras dengan ekosistem autentikasi Microsoft/BINUSMAYA meningkatkan citra modern dan reputasi layanan digital BINUS @Malang. Bagi mahasiswa, dosen, dan staf, ketersediaan informasi jadwal 4 lapangan secara real-time beserta akses riwayat pemesanan (FR-08) meningkatkan kemudahan, kenyamanan, dan transparansi layanan. Di sisi operasional, beban kerja harian Sports Facility Administrator berkurang drastis karena tidak lagi melayani reservasi manual melalui kertas dan aplikasi perpesanan, sementara Facility Manager dan BINUS Management Team memperoleh data utilisasi yang akurat dan akuntabel—termasuk rekam jejak alasan perubahan atau pembatalan booking oleh admin (FR-10)—sebagai dasar evaluasi pemanfaatan Sports and Multipurpose Hall baru.

**Tabel Ringkasan Analisis Kelayakan Ekonomi (Cost–Benefit Summary)**

| Kategori Ekonomi | Komponen Utama | Dampak Revisi Pasca-Analisis & Nilai Ekonomi |
| --- | --- | --- |
| Development Costs (One-Time) | Tenaga kerja seluruh peran tim proyek, modul 12 FR & 5 tabel database, keamanan berlapis, load/concurrency testing 300 pengguna, deployment, dokumentasi, dan pelatihan admin. | Meningkat secara moderat akibat revisi Workplan dari 60 hari menjadi 71 hari (+11 hari), namun tetap wajar untuk skala proyek internal kampus. |
| Operational Costs (Ongoing) | Hosting/server & database (kapasitas 300 pengguna, optimal 06:00–19:00), storage daily backup, layanan pendukung keamanan, dan maintenance berkala. | Biaya infrastruktur rutin sedikit bertambah untuk daily backup, tetapi biaya maintenance jangka panjang ditekan signifikan berkat fitur in-web CRUD. |
| Tangible Benefits | Penghapusan formulir kertas/ATK, eliminasi double booking & kesalahan catat, reservasi ≤5 langkah, kerja admin terpusat tanpa input ulang, dan laporan otomatis (harian/bulanan). | Menghasilkan penghematan biaya operasional langsung dan pemangkasan jam kerja administratif secara berkelanjutan setiap bulan. |
| Intangible Benefits | Peningkatan reputasi digital BINUS @Malang, transparansi jadwal & riwayat booking, pengurangan beban kerja admin, serta data utilisasi yang akuntabel (termasuk alasan ubah/batal di FR-10). | Memberikan nilai strategis jangka panjang bagi kepuasan civitas akademika dan ketepatan pengambilan keputusan Facility Manager serta manajemen BINUS. |

Kesimpulan Kelayakan Ekonomi: Walaupun terdapat kenaikan moderat pada estimasi biaya pengembangan awal akibat tambahan durasi 11 hari di Workplan serta kebutuhan infrastruktur daily backup, manfaat terukur dan tidak terukur jangka panjang—ditambah efisiensi biaya maintenance melalui fitur in-web CRUD—jauh melampaui biaya yang dikeluarkan. Dengan demikian, proyek ini dinyatakan Layak secara Ekonomi (Economically Feasible).

### 5.3 Organizational Feasibility (Kelayakan Organisasi)

Analisis kelayakan organisasi ini merupakan versi revisi pasca-analisis (revised organizational feasibility) yang mengevaluasi keselarasan sistem BINUS Sports Facility Booking System dengan tujuan strategis BINUS @Malang serta tingkat kesiapan penerimaan dari seluruh kelompok stakeholder. Evaluasi ini mempertimbangkan temuan survei kuesioner (requirement elicitation) terhadap 16 responden mahasiswa di fase analisis, perubahan alur kerja dari metode manual ke digital, serta dampak penerapan aturan bisnis dan keamanan baru terhadap kebiasaan pengguna.

- Strategic Alignment (Tingkat Risiko: Rendah)
Sistem ini memiliki keselarasan strategis yang sangat kuat dengan pengembangan Sports and Multipurpose Hall baru di BINUS @Malang yang mencakup empat fasilitas utama (Basketball Court, Futsal Court, Volleyball Court, dan Badminton Court) dengan jam operasional 06:00 AM hingga 07:00 PM. Transformasi dari penggunaan formulir kertas dan aplikasi perpesanan menuju sistem reservasi digital terpusat secara langsung mendukung agenda modernisasi layanan kampus, transparansi ketersediaan fasilitas, serta akurasi evaluasi pemanfaatan gedung baru tersebut. Karena visi sistem sepenuhnya selaras dengan kebutuhan institusi, risiko pada aspek keselarasan strategis tetap berada pada tingkat rendah.
- Project Champion / Sponsor — BINUS Management Team & Facility Manager (Tingkat Risiko: Rendah)
Dukungan dari sponsor proyek tergolong sangat kuat karena BINUS Management Team dan Facility Manager memiliki kepentingan langsung terhadap keberhasilan sistem ini. Fitur pembuatan laporan reservasi harian dan laporan utilisasi bulanan (FR-11), ditambah akuntabilitas pencatatan alasan setiap perubahan atau pembatalan booking oleh admin (FR-10), menjawab kebutuhan manajemen akan data pemanfaatan fasilitas yang akurat dan terukur. Dengan komitmen sponsor dalam memvalidasi aturan bisnis, memfasilitasi koordinasi integrasi autentikasi kampus, serta mendukung sesi pelatihan staf, risiko kurangnya dukungan manajerial tergolong rendah.
- End Users — Students, Lecturers, & Staff hingga 300 Pengguna Aktif (Tingkat Risiko: Rendah → Rendah–Sedang)
Hasil survei kuesioner (requirement elicitation) terhadap 16 responden mahasiswa BINUS @Malang di fase analisis mengonfirmasi bahwa risiko bentrok jadwal dan duplicate bookings merupakan keluhan paling dominan (93,8%) dengan tingkat kebutuhan sistem digital mencapai rata-rata 4,31 dari 5,00 (lihat bagian Appendices), sehingga minat adopsi terhadap sistem digital ini tinggi. Penerimaan pengguna juga didorong oleh pemenuhan NFR Usability—mencakup alur pemesanan maksimal 5 langkah, kemudahan login menggunakan BINUS ID/akun Microsoft, kompatibilitas mobile browser/BINUSMAYA, serta akses riwayat pemesanan (FR-08) dan konfirmasi yang jelas (FR-12). Meski demikian, pasca-analisis muncul aturan ketat seperti pembatasan satu lapangan per slot waktu (FR-05), larangan pembatalan setelah jadwal dimulai (FR-06), serta prosedur keamanan berlapis (2FA, Passkey, CAPTCHA, dan session expiry 24 jam) yang berpotensi menimbulkan sedikit penyesuaian di masa transisi. Oleh karena itu, risiko penerimaan pengguna akhir direvisi menjadi rendah–sedang dan dimitigasi melalui desain antarmuka intuitif, pesan kesalahan yang informatif, serta panduan penggunaan singkat saat peluncuran.
- Operational / Admin Users — Sports Facility Administrator & System Admin (Tingkat Risiko: Rendah → Sedang)
Dari sisi operasional, sistem ini secara signifikan meringankan beban kerja harian Sports Facility Administrator dengan menghapus pencatatan manual melalui formulir kertas, aplikasi perpesanan, serta rekapitulasi laporan bulanan secara manual. Namun, hasil fase analisis menghadirkan tuntutan adaptasi baru yang cukup besar: Sports Facility Administrator harus menguasai panel in-web CRUD untuk mengelola daftar lapangan dan jadwal operasional (FR-09, NFR Maintainability) serta disiplin mematuhi aturan transparansi pencantuman alasan wajib saat mengubah atau membatalkan reservasi (FR-10), sementara System Admin perlu memantau operasional daily backup dan konfigurasi keamanan sistem. Perubahan pola kerja ini menggeser risiko adaptasi operasional dari rendah menjadi sedang, dan telah dimitigasi langsung pada Workplan aktivitas 4.4 (Minggu 15) melalui penyediaan dokumentasi sistem serta pelatihan khusus bagi Sports Facility Administrator dan Facility Manager dengan alokasi durasi yang telah diperpanjang dari 3 hari menjadi 4 hari.

**Tabel Ringkasan Risiko Kelayakan Organisasi**

| Aspek / Stakeholder | Risiko Awal (Planning) | Risiko Revisi (Post-Analysis) | Strategi Mitigasi |
| --- | --- | --- | --- |
| Strategic Alignment | Rendah | Rendah | Menjaga keselarasan fitur dengan operasional Sports and Multipurpose Hall baru BINUS @Malang. |
| Project Champion / Sponsor | Rendah | Rendah | Melibatkan BINUS Management Team & Facility Manager dalam validasi aturan bisnis dan pemanfaatan laporan FR-11. |
| End Users (Students, Lecturers, Staff) | Rendah | Rendah–Sedang | Menyediakan alur booking ≤ 5 langkah, login akun Microsoft, pesan error yang jelas, serta panduan singkat saat peluncuran. |
| Operational / Admin Users (Facility Admin & System Admin) | Rendah | Sedang | Menyediakan dokumentasi lengkap dan sesi pelatihan khusus pada Minggu 15 (Workplan aktivitas 4.4, diperpanjang dari 3 hari menjadi 4 hari). |

Kesimpulan Kelayakan Organisasi: Proyek ini memiliki keselarasan strategis yang tinggi, dukungan penuh dari manajemen kampus, serta tingkat penerimaan yang kuat dari civitas akademika. Risiko adaptasi operasional akibat fitur in-web CRUD, aturan akuntabilitas FR-10, dan prosedur keamanan baru berada pada tingkat rendah hingga sedang dan telah memiliki mitigasi pelatihan yang terencana. Dengan demikian, proyek ini dinyatakan Layak secara Organisasi (Organizationally Feasible).

### 5.4 Kesimpulan Kelayakan Akhir (Overall Feasibility Conclusion)

Berdasarkan hasil revisi analisis kelayakan pasca-analisis terhadap dimensi teknis, ekonomi, dan organisasi, berikut adalah ringkasan keseluruhan tingkat kelayakan proyek BINUS Sports Facility Booking System:

| Dimensi Kelayakan | Status Kelayakan | Tingkat Risiko Revisi | Ringkasan Pertimbangan Utama |
| --- | --- | --- | --- |
| Technical Feasibility | Layak (Technically Feasible) | Rendah–Sedang | Domain bisnis sangat dipahami; peningkatan kompleksitas keamanan (2FA, Passkey, CAPTCHA), concurrency control, dan integrasi Microsoft SSO dimitigasi lewat revisi Workplan 71 hari (+11 hari). |
| Economic Feasibility | Layak (Economically Feasible) | Rendah–Sedang | Kenaikan moderat biaya pengembangan (+11 hari) dan storage daily backup jauh terkompensasi oleh penghematan ATK/kertas, eliminasi double booking, otomatisasi laporan, serta efisiensi maintenance via in-web CRUD. |
| Organizational Feasibility | Layak (Organizationally Feasible) | Rendah–Sedang | Sangat selaras dengan operasional Sports and Multipurpose Hall baru dan didukung penuh oleh sponsor; risiko adaptasi pengguna dan admin dimitigasi melalui alur ≤ 5 langkah serta pelatihan khusus di Minggu 15. |

Rekomendasi Keputusan: Meskipun hasil fase analisis memunculkan sejumlah penyesuaian teknis, penambahan durasi jadwal kerja dari 60 hari menjadi 71 hari (15 minggu), serta kebutuhan adaptasi operasional bagi Administrator, seluruh risiko berada dalam batas terkendali dengan strategi mitigasi yang terukur pada Workplan revisi. Oleh karena itu, proyek BINUS Sports Facility Booking System dinyatakan Layak (Feasible) secara menyeluruh dan direkomendasikan kepada BINUS Management Team serta Facility Manager untuk segera dilanjutkan ke Fase Design (Minggu 7–10).

---

## 6. Requirements Definition

### 6.1 Functional Requirements

Functional Requirements disingkat menjadi FR-00. Angka di belakangnya murni digunakan untuk penomoran dan tidak menunjukkan urutan prioritas pengerjaan, namun seluruh kebutuhan tetap harus diterapkan dalam sistem.

- FR-01 Autentikasi: Sistem hanya dapat diakses oleh mahasiswa, dosen, dan staf terdaftar yang masuk (login) menggunakan kredensial yang valid, misalnya BINUS ID.
- FR-02 Melihat Ketersediaan: Sistem dapat menampilkan fasilitas atau lapangan yang masih tersedia maupun yang sudah dipesan berdasarkan tanggal.
- FR-03 Memesan Slot Waktu Fasilitas: Sistem hanya mengizinkan pengguna melakukan pemesanan pada pukul 06:00 – 19:00.
- FR-04 Pencegahan Bentrok Jadwal: Sistem dapat menolak permintaan pemesanan apabila fasilitas yang dipilih sudah dipesan pengguna lain pada tanggal dan slot waktu yang sama (sudah terpesan).
- FR-05 Satu Pemesanan per Slot: Sistem dapat menolak pemesanan apabila pengguna tersebut sudah memesan lapangan lain pada slot waktu yang sama.
- FR-06 Pembatalan Pemesanan: Sistem memungkinkan pengguna membatalkan pemesanannya sendiri sebelum waktu bermain dimulai.
- FR-07 Pembaruan Otomatis: Sistem harus memperbarui ketersediaan secara langsung setiap kali terjadi pemesanan atau pembatalan.
- FR-08 Riwayat Pemesanan: Sistem memungkinkan pengguna melihat riwayat pemesanan sebelumnya maupun pemesanan yang akan datang.
- FR-09 Pengelolaan Fasilitas: Sistem memungkinkan administrator menambah, mengubah, dan menonaktifkan fasilitas (baik untuk pemeliharaan maupun pembersihan), serta mengatur jadwal operasional.
- FR-10 Pengelolaan Pemesanan: Sistem memungkinkan administrator melihat, mengubah, atau membatalkan setiap catatan pemesanan; perubahan dan pembatalan tersebut wajib disertai alasan.
- FR-11 Laporan: Sistem menghasilkan laporan reservasi harian dan laporan utilisasi bulanan.
- FR-12 Konfirmasi: Sistem menampilkan konfirmasi pemesanan yang memuat lapangan, tanggal, dan waktu sebelum pengguna menyetujuinya.

### 6.2 Nonfunctional Requirements

- Keamanan (Security): Sistem harus memiliki enkripsi data pengguna, fitur autentikasi dua faktor (2FA), integrasi Passkey, serta rate limiting (hanya mendukung pengguna di bawah 300 dan mencegah masuknya bot menggunakan CAPTCHA), dengan masa berlaku sesi login 24 jam.
- Validasi Data dan Keandalan (Data Validation & Reliability): Tidak boleh ada pemesanan yang hilang maupun terduplikasi, termasuk ketika terjadi permintaan bersamaan untuk slot yang sama.
- Ketersediaan Sistem (System Availability): Sistem harus dapat diakses setiap saat (terutama pada pukul 06:00 – 19:00), kecuali saat pemeliharaan, dan wajib menjalankan pencadangan data (backup) harian.
- Kinerja (Performance): Sistem mendukung 300 pengguna aktif yang mengakses situs.
- Kegunaan (Usability): Pengguna baru dapat melakukan pemesanan dalam maksimal 5 langkah (alur tercepat adalah masuk dengan akun Microsoft, lalu melakukan verifikasi). Sistem kompatibel dengan browser perangkat mobile dan menampilkan pesan kesalahan yang jelas (misalnya ketika nama pengguna atau kata sandi salah).
- Kemudahan Pemeliharaan (Maintainability): Administrator dapat mengubah daftar lapangan dan jam operasional tanpa mengubah kode program (melalui fitur CRUD di dalam web).

---

## 7. Functional Model

Functional Model menggambarkan proses bisnis dan fungsi utama yang akan didukung oleh BINUS Sports Facility Booking System berdasarkan kebutuhan pengguna dan sistem eksternal. Pemodelan ini mencakup Use-Case Diagram, Use-Case Descriptions, dan Activity Diagrams untuk menjelaskan alur penggunaan sistem serta memastikan kebutuhan fungsional (FR-01 hingga FR-12) dan aturan operasional dari empat fasilitas olahraga di BINUS @Malang dapat terpenuhi.

### 7.1 Use-Case Diagram

Use-Case Diagram menggambarkan interaksi antara empat aktor dengan sebelas fungsi utama dalam BINUS Sports Facility Booking System. Diagram ini menunjukkan peran dan hak akses masing-masing aktor, yaitu Registered User, Administrator, Facility Manager, serta Microsoft Authentication Service sebagai sistem eksternal yang mendukung proses autentikasi pengguna.

> *[Gambar 7.1 Use-Case Diagram BINUS Sports Facility Booking System.]*

Berdasarkan Diagram Use-Case tersebut, interaksi aktor dan relasi antar use-case dalam sistem adalah sebagai berikut:

Aktor Sistem (4 Aktor):

- Registered User: Generalisasi dari mahasiswa, dosen, dan staf terdaftar yang memiliki hak akses untuk melakukan autentikasi (UC-01), melihat ketersediaan lapangan (UC-02), memesan fasilitas (UC-03), membatalkan reservasi (UC-06), serta melihat riwayat pemesanan (UC-07).
- Sports Facility Administrator: Bertanggung jawab melakukan autentikasi (UC-01), memantau ketersediaan (UC-02), mengelola data fasilitas dan jam operasional secara in-web CRUD (UC-08), mengelola catatan reservasi (UC-09), serta menyusun laporan (UC-11).
- Facility Manager: Berperan meninjau laporan reservasi harian dan laporan tingkat utilisasi fasilitas bulanan (UC-11) untuk evaluasi manajemen.
- Microsoft Authentication Service (<<system>>): Sistem eksternal yang memverifikasi kredensial BINUS ID / Akun Microsoft (Single Sign-On) beserta lapisan keamanan 2FA dan Passkey pada proses (UC-01).

Relasi Fungsional (<<include>>):

- Proses pemesanan fasilitas (UC-03) menyertakan (<<include>>) pengecekan ketersediaan jadwal (UC-02), tampilan rincian konfirmasi sebelum pemesanan disimpan (UC-04), dan pembaruan status slot secara real-time (UC-05).
- Proses pembatalan reservasi oleh pengguna (UC-06) menyertakan (<<include>>) pembaruan otomatis status ketersediaan slot (UC-05).
- Proses pengelolaan catatan pemesanan oleh Administrator (UC-09) menyertakan (<<include>>) pencatatan alasan perubahan atau pembatalan yang bersifat wajib (UC-10) serta pembaruan status ketersediaan slot terkait (UC-05).

### 7.2 Use-Case Descriptions

Use-Case Descriptions menjelaskan secara rinci interaksi antara aktor dan sistem dalam setiap proses bisnis utama. Setiap use case disusun menggunakan format fully developed table berdasarkan standar Dennis, Wixom dan Tegarden. Deskripsi ini mencakup trigger, preconditions, postconditions, normal flow, serta alternate/exceptional flows.

Seluruh deskripsi disusun untuk mencakup 12 Functional Requirements dan 6 kategori Non-Functional Requirements. Pada bagian ini disajikan enam spesifikasi use case utama (UC-01, UC-03, UC-06, UC-08, UC-09, dan UC-11), serta ringkasan lima use case pendukung (UC-02, UC-04, UC-05, UC-07, dan UC-10).

**Tabel 7.1 Deskripsi Use Case UC-01: Authenticate User**

| Komponen | Keterangan |
| --- | --- |
| Use Case Name | Authenticate User |
| ID | UC-01 |
| Importance Level | High |
| Primary Actor | Registered User (Student, Lecturer, Staff), Sports Facility Administrator |
| Use Case Type | Detail, Essential |
| Stakeholders & Interests | • Registered User & Administrator: Membutuhkan proses login yang cepat, aman, dan menggunakan kredensial kampus tanpa membuat akun baru.<br>• System Admin & BINUS Management: Memastikan hanya civitas akademika terdaftar yang dapat mengakses sistem dengan perlindungan keamanan berlapis. |
| Brief Description | Use case ini menjelaskan proses autentikasi pengguna menggunakan BINUS ID / akun Microsoft SSO beserta verifikasi keamanan (CAPTCHA, 2FA/Passkey) dan pembuatan profil pengguna otomatis saat login pertama kali. |
| Trigger | Pengguna membuka portal BINUS Sports Facility Booking System dan memilih tombol masuk (Login with Microsoft Account). |
| Relationships | • Association: Registered User, Administrator, Microsoft Authentication Service (<<system>>) |
| Normal Flow of Events | 1. Pengguna mengakses halaman login sistem.<br>2. Sistem memvalidasi beban trafik (rate limiting) dan menampilkan verifikasi CAPTCHA.<br>3. Pengguna menyelesaikan CAPTCHA dan memasukkan kredensial BINUS ID / akun Microsoft.<br>4. Sistem meneruskan permintaan autentikasi ke Microsoft Authentication Service.<br>5. Microsoft Authentication Service memvalidasi kredensial serta meminta verifikasi 2FA atau Passkey.<br>6. Pengguna menyelesaikan tantangan 2FA/Passkey.<br>7. Jika pengguna baru pertama kali masuk, sistem membuat data profil User secara otomatis sesuai peran (Student/Lecturer/Staff/Admin).<br>8. Sistem membuat sesi login terenkripsi dengan masa berlaku 24 jam dan mengarahkan pengguna ke halaman utama. |
| Subflows | Tidak ada. |
| Alternate / Exceptional Flows | • 3a. Kredensial Salah atau CAPTCHA Gagal: Microsoft Authentication Service menolak autentikasi dan sistem menampilkan pesan kesalahan yang jelas tanpa membuka akses.<br>• 2a. Batas Kapasitas Pengguna Penuh: Jika pengguna aktif melebihi batas 300 pengguna, sistem menahan akses sementara dan menampilkan pesan antrean.<br>• 8a. Sesi Kedaluwarsa (> 24 Jam): Sistem mengakhiri sesi secara otomatis dan meminta pengguna melakukan autentikasi ulang. |
| Preconditions | Pengguna memiliki akun BINUS ID / Microsoft aktif dan perangkat terhubung ke jaringan internet. |
| Postconditions | Pengguna terautentikasi, data User tersimpan di basis data (jika login pertama), dan sesi aktif selama 24 jam tercatat. |

**Tabel 7.2 Deskripsi Use Case UC-03: Book Sports Facility**

| Komponen | Keterangan |
| --- | --- |
| Use Case Name | Book Sports Facility |
| ID | UC-03 |
| Importance Level | High |
| Primary Actor | Registered User |
| Use Case Type | Detail, Essential |
| Stakeholders & Interests | • Registered User: Ingin memesan lapangan olahraga dengan cepat ( langkah) tanpa bentrok jadwal.<br>• Sports Facility Administrator: Membutuhkan pencatatan reservasi otomatis yang akurat tanpa duplikasi. |
| Brief Description | Use case ini memungkinkan pengguna terdaftar memeriksa ketersediaan lapangan, memilih slot waktu 1 jam, memvalidasi aturan anti-konflik, meninjau layar konfirmasi, dan menyimpan pemesanan secara otomatis. |
| Trigger | Pengguna yang telah login memilih menu pemesanan fasilitas olahraga. |
| Relationships | • Association: Registered User<br>• Include: UC-02 (View Facility Availability), UC-04 (Confirm Booking), UC-05 (Update Facility Availability) |
| Normal Flow of Events | 1. (Langkah 1) Pengguna memilih jenis lapangan (Basketball, Futsal, Volleyball, atau Badminton Court) dan tanggal bermain.<br>2. (Langkah 2) Sistem menjalankan UC-02 dan menampilkan daftar slot waktu berdurasi 1 jam pada rentang jam operasional 06:00–19:00 beserta statusnya.<br>3. (Langkah 3) Pengguna memilih satu slot waktu berstatus Available.<br>4. Sistem mengunci slot sementara (concurrency lock) dan memvalidasi aturan bisnis: jam berada di 06:00–19:00 (FR-03), slot belum dipesan pengguna lain (FR-04), dan pengguna tidak memiliki pemesanan lain pada jam yang sama (FR-05).<br>5. (Langkah 4) Sistem menjalankan UC-04 dengan menampilkan rincian konfirmasi lapangan, tanggal, dan jam bermain.<br>6. (Langkah 5) Pengguna menekan tombol konfirmasi pemesanan.<br>7. Sistem menyimpan data Booking berstatus Confirmed dan menjalankan UC-05 untuk memperbarui status slot menjadi Booked secara real-time. |
| Subflows | • S-1 (UC-02 View Facility Availability): Sistem mengambil data jadwal dari entitas SportsFacility dan Schedule sesuai tanggal yang dipilih.<br>• S-2 (UC-04 Confirm Booking): Sistem merangkum informasi reservasi sebelum komitmen akhir.<br>• S-3 (UC-05 Update Facility Availability): Sistem mengubah slotStatus menjadi Booked. |
| Alternate / Exceptional Flows | • 4a. Slot Sudah Dipesan Pengguna Lain (FR-04) / Permintaan Bersamaan: Jika slot baru saja terisi oleh permintaan lain pada detik yang sama, sistem melepas kunci, menolak permintaan, dan menampilkan notifikasi bahwa slot tidak lagi tersedia.<br>• 4b. Pengguna Sudah Memiliki Pemesanan di Jam yang Sama (FR-05): Sistem menolak pemesanan dan menampilkan pesan bahwa satu pengguna hanya boleh memesan satu fasilitas per slot waktu.<br>• 4c. Di Luar Jam Operasional (FR-03): Sistem menonaktifkan opsi di luar pukul 06:00–19:00. |
| Preconditions | Pengguna telah terautentikasi (UC-01) dan lapangan berada dalam status Active. |
| Postconditions | Data Booking baru tercatat dengan status Confirmed dan status ketersediaan slot pada Schedule langsung berubah menjadi Booked. |

**Tabel 7.3 Deskripsi Use Case UC-06: Cancel Booking**

| Komponen | Keterangan |
| --- | --- |
| Use Case Name | Cancel Booking |
| ID | UC-06 |
| Importance Level | High |
| Primary Actor | Registered User |
| Use Case Type | Detail, Essential |
| Stakeholders & Interests | • Registered User: Ingin membatalkan jadwal yang tidak jadi digunakan.<br>• Civitas Akademika Lain: Mendapatkan kembali akses ke slot lapangan yang telah dibatalkan secara langsung. |
| Brief Description | Use case ini memungkinkan pengguna membatalkan reservasi miliknya sendiri sebelum waktu bermain dimulai, lalu mengembalikan status slot lapangan menjadi tersedia secara otomatis. |
| Trigger | Pengguna membuka daftar reservasi mendatang dan memilih opsi batalkan pada salah satu pemesanan. |
| Relationships | • Association: Registered User<br>• Include: UC-05 (Update Facility Availability) |
| Normal Flow of Events | 1. Pengguna membuka menu riwayat/daftar pemesanan aktif (UC-07).<br>2. Pengguna memilih reservasi berstatus Confirmed dan menekan tombol Cancel Booking.<br>3. Sistem memeriksa waktu saat ini dibandingkan dengan waktu mulai jadwal (currentTime < startTime).<br>4. Sistem menampilkan dialog konfirmasi pembatalan.<br>5. Pengguna menyetujui pembatalan.<br>6. Sistem mengubah status Booking menjadi Cancelled dan menjalankan UC-05 untuk memperbarui status slot menjadi Available secara otomatis. |
| Subflows | • S-1 (UC-05 Update Facility Availability): Sistem mengubah slotStatus dari Booked kembali menjadi Available. |
| Alternate / Exceptional Flows | • 3a. Waktu Bermain Sudah Dimulai atau Terlewat (currentTime >= startTime): Sistem menolak pembatalan, menonaktifkan tombol batal, dan menampilkan pesan bahwa pembatalan tidak dapat dilakukan setelah jadwal dimulai (FR-06). |
| Preconditions | Pengguna telah login (UC-01) dan memiliki reservasi aktif berstatus Confirmed yang belum melewati waktu mulai. |
| Postconditions | Status Booking berubah menjadi Cancelled dan slot jadwal pada Schedule kembali tersedia (Available) bagi pengguna lain. |

**Tabel 7.4 Deskripsi Use Case UC-08: Manage Facilities & Schedules**

| Komponen | Keterangan |
| --- | --- |
| Use Case Name | Manage Facilities & Schedules |
| ID | UC-08 |
| Importance Level | High |
| Primary Actor | Sports Facility Administrator |
| Use Case Type | Detail, Essential |
| Stakeholders & Interests | • Sports Facility Administrator: Dapat memperbarui daftar lapangan, status perawatan, dan jam operasional langsung melalui antarmuka web (in-web CRUD) tanpa mengubah kode program.<br>• Registered User: Mendapatkan informasi lapangan dan jadwal operasional yang akurat. |
| Brief Description | Use case ini memungkinkan Administrator menambah, mengubah, menonaktifkan fasilitas olahraga (misalnya untuk maintenance atau cleaning), serta mengatur jadwal operasional harian. |
| Trigger | Administrator memilih menu manajemen fasilitas dan jadwal pada panel admin. |
| Relationships | • Association: Sports Facility Administrator |
| Normal Flow of Events | 1. Administrator membuka halaman Facility & Schedule Management.<br>2. Sistem menampilkan daftar fasilitas olahraga beserta status terkini (Active, Maintenance, Cleaning, Inactive) dan jam operasional.<br>3. Administrator memilih aksi pengelolaan: menambah fasilitas baru, mengubah rincian fasilitas, mengubah status fasilitas, atau memperbarui jadwal operasional.<br>4. Administrator memasukkan perubahan data dan menekan tombol Save.<br>5. Sistem memvalidasi kelengkapan data, menyimpan pembaruan ke entitas SportsFacility dan Schedule, serta menampilkan konfirmasi berhasil. |
| Subflows | • S-1 (Deactivate Facility): Administrator mengubah status lapangan menjadi Maintenance atau Cleaning, dan sistem otomatis memblokir slot terkait (Blocked) agar tidak dapat dipesan pengguna. |
| Alternate / Exceptional Flows | • 5a. Data Tidak Lengkap atau Format Jam Tidak Valid: Sistem menahan penyimpanan dan menampilkan pesan kesalahan validasi pada kolom terkait. |
| Preconditions | Administrator telah terautentikasi dengan hak akses Admin (UC-01). |
| Postconditions | Perubahan data fasilitas dan jadwal operasional tersimpan dan langsung berlaku pada tampilan ketersediaan pengguna. |

**Tabel 7.5 Deskripsi Use Case UC-09: Manage Booking Records**

| Komponen | Keterangan |
| --- | --- |
| Use Case Name | Manage Booking Records |
| ID | UC-09 |
| Importance Level | High |
| Primary Actor | Sports Facility Administrator |
| Use Case Type | Detail, Essential |
| Stakeholders & Interests | • Sports Facility Administrator: Dapat menyesuaikan atau membatalkan reservasi pengguna jika terjadi kondisi darurat atau kebutuhan acara kampus.<br>• Facility Manager & Pengguna: Mendapatkan transparansi dan akuntabilitas atas setiap perubahan/pembatalan oleh admin. |
| Brief Description | Use case ini memungkinkan Administrator melihat seluruh catatan pemesanan, serta memodifikasi atau membatalkan reservasi dengan kewajiban mencantumkan alasan tindakan. |
| Trigger | Administrator membuka daftar seluruh reservasi dan memilih untuk mengubah atau membatalkan salah satu data pemesanan. |
| Relationships | • Association: Sports Facility Administrator<br>• Include: UC-05 (Update Facility Availability), UC-10 (Record Modification/Cancellation Reason) |
| Normal Flow of Events | 1. Administrator membuka halaman All Booking Records dan memilih data reservasi tertentu.<br>2. Administrator memilih aksi Modify Booking (memindahkan slot/lapangan) atau Cancel Booking.<br>3. Sistem menjalankan UC-10 dengan menampilkan kolom wajib untuk mengisi alasan perubahan atau pembatalan (actionReason).<br>4. Administrator mengisi alasan tindakan dengan jelas dan menekan tombol simpan.<br>5. Sistem memvalidasi bahwa kolom alasan tidak kosong dan slot pengganti tersedia (jika modifikasi).<br>6. Sistem menyimpan perubahan pada Booking (status Modified atau Cancelled) beserta identitas admin (modifiedBy), lalu menjalankan UC-05 untuk memperbarui ketersediaan slot terkait. |
| Subflows | • S-1 (UC-10 Record Modification/Cancellation Reason): Sistem merekam teks alasan ke atribut actionReason.<br>• S-2 (UC-05 Update Facility Availability): Sistem membebaskan slot lama menjadi Available (dan mengunci slot baru menjadi Booked jika dimodifikasi). |
| Alternate / Exceptional Flows | • 5a. Administrator Lupa Mengisi Alasan: Jika kolom alasan kosong, sistem menolak proses penyimpanan dan menampilkan peringatan wajib mengisi alasan (FR-10).<br>• 5b. Slot Baru Sudah Terisi (Saat Modifikasi): Sistem menolak pemindahan jadwal dan meminta Administrator memilih slot lain yang masih Available. |
| Preconditions | Administrator telah terautentikasi (UC-01) dan terdapat catatan reservasi di dalam sistem. |
| Postconditions | Catatan pemesanan diperbarui dengan status baru, alasan perubahan/pembatalan tersimpan untuk audit, dan ketersediaan slot langsung terbarui. |

**Tabel 7.6 Deskripsi Use Case UC-11: Generate Reports**

| Komponen | Keterangan |
| --- | --- |
| Use Case Name | Generate Reports |
| ID | UC-11 |
| Importance Level | Medium |
| Primary Actor | Sports Facility Administrator, Facility Manager |
| Use Case Type | Detail, Essential |
| Stakeholders & Interests | • Facility Manager & BINUS Management Team: Membutuhkan laporan reservasi harian dan utilisasi bulanan yang akurat untuk evaluasi pemanfaatan gedung.<br>• Sports Facility Administrator: Tidak perlu merekap data laporan secara manual. |
| Brief Description | Use case ini memungkinkan Administrator dan Facility Manager menghasilkan laporan reservasi harian serta laporan tingkat utilisasi fasilitas bulanan secara otomatis berdasarkan data transaksi sistem. |
| Trigger | Administrator atau Facility Manager membuka menu laporan dan memilih jenis serta periode laporan. |
| Relationships | • Association: Sports Facility Administrator, Facility Manager |
| Normal Flow of Events | 1. Aktor membuka halaman Reports & Analytics.<br>2. Aktor memilih jenis laporan (Daily Reservation Report atau Monthly Utilization Report) beserta tanggal atau bulan/tahun yang diinginkan.<br>3. Aktor menekan tombol Generate Report.<br>4. Sistem mengambil data transaksi dari entitas Booking dan SportsFacility sesuai periode pilihan, menghitung total reservasi serta persentase utilisasi, dan menyimpannya ke entitas Report.<br>5. Sistem menampilkan ringkasan laporan di layar dan menyediakan opsi unduh berkas (export summary). |
| Subflows | Tidak ada. |
| Alternate / Exceptional Flows | • 4a. Tidak Ada Transaksi pada Periode Pilihan: Sistem tetap menghasilkan laporan dengan nilai total reservasi 0 dan tingkat utilisasi 0% disertai keterangan tidak ada aktivitas pemesanan. |
| Preconditions | Administrator telah terautentikasi (UC-01) untuk membuat laporan, dan laporan siap ditinjau oleh Facility Manager. |
| Postconditions | Laporan harian atau bulanan berhasil dibuat, tercatat di entitas Report, dan dapat ditinjau maupun diunduh. |

**Tabel 7.7 Ringkasan Use Case Pendukung (UC-02, UC-04, UC-05, UC-07, UC-10)**

| Kode | Nama Use Case | Aktor / Pemicu | Deskripsi Singkat |
| --- | --- | --- | --- |
| UC-02 | View Facility Availability | Registered User, Administrator (juga di-include oleh UC-03) | Menampilkan daftar lapangan dan ketersediaan slot waktu per 1 jam pada rentang 06:00–19:00 berdasarkan tanggal pilihan (FR-02). |
| UC-04 | Confirm Booking | Di-include otomatis oleh UC-03 | Menampilkan ringkasan detail lapangan, tanggal, dan slot waktu untuk konfirmasi pengguna sebelum pemesanan disimpan (FR-12). |
| UC-05 | Update Facility Availability | Di-include otomatis oleh UC-03, UC-06, dan UC-09 | Memperbarui status ketersediaan slot (Available / Booked) secara real-time setiap kali terjadi pemesanan, pembatalan, atau modifikasi (FR-07). |
| UC-07 | View Booking History | Registered User | Menampilkan daftar riwayat pemesanan masa lalu (Completed/Cancelled) maupun jadwal pemesanan yang akan datang (Confirmed/Modified) milik pengguna (FR-08). |
| UC-10 | Record Modification/Cancellation Reason | Di-include otomatis oleh UC-09 | Mewajibkan Administrator menginput alasan tertulis setiap kali mengubah atau membatalkan catatan pemesanan pengguna demi akuntabilitas (FR-10). |

### 7.3 Activity Diagrams

Activity Diagrams menggambarkan workflow, pembagian tugas setiap peran melalui swimlane, serta titik decision nodes dalam proses utama BINUS Sports Facility Booking System. Diagram ini digunakan untuk memastikan aturan operasional sistem berjalan sesuai ketentuan, seperti batas kapasitas 300 pengguna, proses pemesanan maksimal lima langkah, pencegahan bentrok jadwal, batas waktu pembatalan, serta kewajiban Administrator untuk mencatat alasan pembatalan.

#### 7.3.1 Proses Pemesanan Lapangan (Book Sports Facility)

Diagram berikut menggambarkan alur menyeluruh mulai dari akses portal, verifikasi CAPTCHA, autentikasi Single Sign-On dengan 2FA/Passkey melalui Microsoft Authentication Service, hingga alur pemesanan lapangan dalam lima langkah oleh pengguna beserta validasi anti-konflik dan pembaruan status slot secara otomatis.

> *[Gambar 7.2 Activity Diagram Proses Pemesanan Lapangan (Book Sports Facility).]*

#### 7.3.2 Proses Pembatalan Pemesanan oleh Pengguna (Cancel Booking)

Diagram berikut memodelkan alur pembatalan reservasi oleh Registered User melalui riwayat pemesanan, yang mencakup validasi aturan batas waktu (currentTime < startTime) sebelum sistem membatalkan pesanan dan mengembalikan status slot menjadi Available.

> *[Gambar 7.3 Activity Diagram Proses Pembatalan Pemesanan oleh Pengguna (Cancel Booking).]*

#### 7.3.3 Pengelolaan Fasilitas, Pemesanan, dan Laporan oleh Administrator

Diagram berikut memodelkan tiga alur operasional utama di panel Administrator, yakni pengelolaan fasilitas dan jadwal (in-web CRUD), modifikasi atau pembatalan catatan reservasi dengan kewajiban pengisian alasan (UC-10), serta pembuatan laporan harian dan utilisasi bulanan untuk ditinjau oleh Facility Manager.

> *[Gambar 7.4 Activity Diagram Pengelolaan Fasilitas, Pemesanan, dan Laporan oleh Administrator.]*

---

## 8. Structural Models

Structural Models menggambarkan struktur statis BINUS Sports Facility Booking System melalui kelas-kelas domain beserta atribut, tanggung jawab, dan relasi antarkelasnya. Bagian ini terdiri atas CRC Cards yang memetakan tanggung jawab dan kolaborasi setiap kelas, Class Diagram yang memvisualisasikan struktur kelas domain secara utuh, serta Object Diagrams yang menyajikan contoh kondisi objek pada skenario operasional tertentu.

### 8.1 CRC Cards

CRC Cards digunakan untuk memetakan tanggung jawab (responsibilities), kolaborasi antar-kelas (collaborators), atribut, serta relasi dari kelima kelas domain inti dalam sistem.

**Tabel 8.1 CRC Card — User**

| Class Name: User | ID: CRC-01 |
| --- | --- |
| Type: Concrete, Domain | Associated Use Cases: UC-01, UC-03, UC-06, UC-07, UC-08, UC-09, UC-10, UC-11 |
| Description: Merepresentasikan seluruh pengguna terdaftar sistem (Student, Lecturer, Staff, Admin, dan Facility Manager) yang terautentikasi melalui BINUS ID / Microsoft SSO beserta status keamanan 2FA dan batas sesi login 24 jam. |  |
| Responsibilities | Collaborators |
| • Memverifikasi kredensial login menggunakan BINUS ID dan token (authenticate)<br>• Memvalidasi kode 2FA atau Passkey (verify2FAOrPasskey)<br>• Mengambil daftar riwayat pemesanan pengguna (getBookingHistory)<br>• Mengakhiri sesi login pengguna (logout) | • Booking<br>• Report |
| Attributes:<br>- userId: String<br>- binusId: String<br>- name: String<br>- email: String<br>- role: Enum {Student, Lecturer, Staff, Admin, Facility Manager}<br>- isTwoFactorEnabled: Boolean<br>- sessionExpiry: DateTime | Relationships:<br>• Generalization: —<br>• Aggregation: —<br>• Other Associations: User (1) makes / manages Booking (0..*); User (1) generates / views Report (0..*) |

**Tabel 8.2 CRC Card — SportsFacility**

| Class Name: SportsFacility | ID: CRC-02 |
| --- | --- |
| Type: Concrete, Domain | Associated Use Cases: UC-02, UC-03, UC-04, UC-05, UC-07, UC-08, UC-09, UC-11 |
| Description: Merepresentasikan empat fasilitas olahraga di Sports and Multipurpose Hall BINUS @Malang (Basketball Court, Futsal Court, Volleyball Court, dan Badminton Court) beserta jam operasional (06:00–19:00) dan status ketersediaannya. |  |
| Responsibilities | Collaborators |
| • Menambahkan data fasilitas baru melalui fitur in-web CRUD (addFacility)<br>• Memperbarui informasi dan jam operasional fasilitas (updateFacility)<br>• Mengubah status fasilitas seperti Active, Maintenance, Cleaning, atau Inactive (setStatus)<br>• Mengambil daftar slot jadwal yang tersedia pada tanggal tertentu (getAvailableSlots) | • Schedule<br>• Booking |
| Attributes:<br>- facilityId: String<br>- facilityName: String<br>- operatingStartTime: Time (06:00)<br>- operatingEndTime: Time (19:00)<br>- status: Enum {Active, Maintenance, Cleaning, Inactive} | Relationships:<br>• Generalization: —<br>• Aggregation (Composition): SportsFacility (1) has Schedule (1..*)<br>• Other Associations: SportsFacility (1) booked in Booking (0..*) |

**Tabel 8.3 CRC Card — Schedule**

| Class Name: Schedule | ID: CRC-03 |
| --- | --- |
| Type: Concrete, Domain | Associated Use Cases: UC-02, UC-03, UC-04, UC-05, UC-06, UC-07, UC-08, UC-09, UC-11 |
| Description: Merepresentasikan slot waktu reservasi berdurasi tepat 1 jam pada tanggal tertentu untuk setiap fasilitas olahraga, termasuk mekanisme penguncian slot (concurrency control) untuk mencegah pemesanan ganda saat permintaan bersamaan. |  |
| Responsibilities | Collaborators |
| • Memeriksa ketersediaan slot pada fasilitas, tanggal, dan jam tertentu (checkSlotAvailability)<br>• Mengunci slot sementara saat transaksi berlangsung untuk concurrency control (lockSlot)<br>• Memperbarui status slot menjadi Available, Booked, atau Blocked (updateSlotStatus)<br>• Mengatur rentang jadwal operasional slot (setOperatingSchedule) | • SportsFacility<br>• Booking |
| Attributes:<br>- scheduleId: String<br>- facilityId: String<br>- date: Date<br>- startTime: Time<br>- endTime: Time (durasi tepat 1 jam)<br>- slotStatus: Enum {Available, Booked, Blocked} | Relationships:<br>• Generalization: —<br>• Aggregation (Composition): Bagian dari SportsFacility (1)<br>• Other Associations: Schedule (1) reserved by Booking (0..1) |

**Tabel 8.4 CRC Card — Booking**

| Class Name: Booking | ID: CRC-04 |
| --- | --- |
| Type: Concrete, Domain | Associated Use Cases: UC-03, UC-04, UC-05, UC-06, UC-07, UC-08, UC-09, UC-10, UC-11 |
| Description: Merepresentasikan catatan transaksi reservasi fasilitas olahraga yang mencakup validasi aturan bisnis (jam operasional 06:00–19:00, anti-bentrok FR-04, batas satu lapangan per slot FR-05), konfirmasi pemesanan, pembatalan pengguna, serta catatan perubahan atau pembatalan oleh Administrator dengan alasan wajib (FR-10). |  |
| Responsibilities | Collaborators |
| • Memvalidasi aturan bisnis pemesanan meliputi jam 06:00–19:00, FR-04, dan FR-05 (validateBookingRules)<br>• Membuat catatan pemesanan baru (createBooking)<br>• Mengonfirmasi persetujuan pemesanan (confirmBooking)<br>• Memproses pembatalan mandiri oleh pengguna sebelum waktu bermain dimulai (cancelByUser)<br>• Memproses perubahan atau pembatalan pemesanan oleh Administrator beserta alasan wajib (modifyByAdmin, cancelByAdmin) | • User<br>• SportsFacility<br>• Schedule<br>• Report |
| Attributes:<br>- bookingId: String<br>- userId: String<br>- facilityId: String<br>- scheduleId: String<br>- bookingStatus: Enum {Pending, Confirmed, Modified, Cancelled, Completed, Rejected}<br>- createdAt: DateTime<br>- actionReason: String<br>- modifiedBy: String | Relationships:<br>• Generalization: —<br>• Aggregation: Bagian yang dirangkum oleh Report (0..*)<br>• Other Associations: Dibuat/dikelola oleh User (1); menempati Schedule (1); memesan SportsFacility (1) |

**Tabel 8.5 CRC Card — Report**

| Class Name: Report | ID: CRC-05 |
| --- | --- |
| Type: Concrete, Domain | Associated Use Cases: UC-11 |
| Description: Merepresentasikan laporan reservasi harian dan laporan utilisasi bulanan yang dihasilkan oleh Sports Facility Administrator serta ditinjau oleh Facility Manager untuk evaluasi pemanfaatan fasilitas olahraga. |  |
| Responsibilities | Collaborators |
| • Menghasilkan laporan reservasi harian berdasarkan tanggal tertentu (generateDailyReport)<br>• Menghasilkan laporan tingkat utilisasi bulanan (generateMonthlyUtilization)<br>• Mengekspor ringkasan laporan ke dalam berkas (exportSummary) | • User<br>• Booking |
| Attributes:<br>- reportId: String<br>- reportType: Enum {DailyReservation, MonthlyUtilization}<br>- periodStart: Date<br>- periodEnd: Date<br>- totalBookings: Integer<br>- utilizationRate: Float<br>- generatedAt: DateTime<br>- generatedBy: String | Relationships:<br>• Generalization: —<br>• Aggregation: Report (0..*) summarizes Booking (1..*)<br>• Other Associations: Dihasilkan/ditinjau oleh User (1) |

### 8.2 Class Diagram

Domain Class Diagram pada Gambar 8.1 memvisualisasikan struktur statis dari lima kelas domain inti beserta atribut, visibilitas, operasi (methods), relasi, dan multiplicity yang mendasari perancangan basis data serta arsitektur perangkat lunak sistem.

> *[Gambar 8.1 Domain Class Diagram BINUS Sports Facility Booking System.]*

Penjelasan relasi dan multiplicity utama pada Gambar 8.1 adalah sebagai berikut:

- User (1) — Booking (0..*): Relasi makes / manages yang menunjukkan bahwa satu pengguna terdaftar dapat membuat banyak transaksi pemesanan dari waktu ke waktu atau belum memiliki pemesanan sama sekali, serta dapat mengelola catatan pemesanan apabila memiliki peran Admin.
- SportsFacility (1) — Schedule (1..*): Relasi komposisi (has) yang menunjukkan bahwa keberadaan slot jadwal bergantung penuh pada fasilitas olahraga terkait; satu fasilitas memiliki banyak slot waktu berdurasi tepat 1 jam dalam rentang jam operasional 06:00–19:00.
- Schedule (1) — Booking (0..1): Relasi reserved by yang memodelkan aturan bisnis pencegahan bentrok jadwal (FR-04), yakni satu slot waktu aktif maksimal hanya dapat ditempati oleh satu reservasi berstatus aktif (Confirmed) pada satu waktu. Apabila sebuah pemesanan dibatalkan, status slot kembali menjadi Available untuk reservasi aktif baru, sedangkan catatan pembatalan tersimpan sebagai riwayat (Cancelled) tanpa menempati slot aktif tersebut.
- SportsFacility (1) — Booking (0..*): Relasi booked in yang menunjukkan bahwa satu fasilitas olahraga dapat dipesan berkali-kali pada berbagai tanggal dan slot waktu yang berbeda.
- User (1) — Report (0..*): Relasi generates / views yang menunjukkan bahwa pengguna dengan peran Admin atau Facility Manager dapat menghasilkan serta meninjau berbagai laporan operasional.
- Report (0..*) — Booking (1..*): Relasi agregasi (summarizes) yang menunjukkan bahwa setiap laporan merangkum satu atau lebih catatan pemesanan untuk menghitung total reservasi harian dan persentase utilisasi bulanan (FR-11).

### 8.3 Object Diagrams

Object Diagrams menyajikan contoh instan nyata (runtime snapshot) dari Class Diagram pada kondisi operasional tertentu untuk memvalidasi penerapan aturan bisnis secara konkret.

#### 8.3.1 Snapshot Transaksi Pemesanan Berhasil

Gambar 8.2 menggambarkan skenario seorang mahasiswa (u1 : User, role = Student) yang berhasil memesan Badminton Court (f4 : SportsFacility)—fasilitas dengan minat penggunaan tertinggi sebesar 93,8% berdasarkan hasil survei pada Lampiran A—untuk jadwal tanggal 14 Desember 2026 pukul 16:00–17:00 (s1 : Schedule). Setelah seluruh aturan bisnis (FR-03, FR-04, FR-05) tervalidasi dan pengguna menyetujui tampilan konfirmasi (FR-12), objek b1 : Booking tersimpan dengan status Confirmed dan slotStatus pada s1 otomatis diperbarui menjadi Booked (FR-07).

> *[Gambar 8.2 Object Diagram Snapshot 8.3a — Transaksi Pemesanan Lapangan Berhasil.]*

#### 8.3.2 Snapshot Pembatalan oleh Administrator dan Pelaporan

Gambar 8.3 menggambarkan skenario ketika Sports Facility Administrator (u2 : User, role = Admin) mengubah status Futsal Court (f2 : SportsFacility) menjadi Maintenance (FR-09), memblokir jadwal terkait (s2 : Schedule, slotStatus = Blocked), serta membatalkan pemesanan terdampak (b2 : Booking, bookingStatus = Cancelled) dengan mencantumkan alasan wajib actionReason = "Perawatan lantai lapangan mendadak" dan mencatat identitas pengubah pada modifiedBy (FR-10). Pada akhir jam operasional, Administrator tersebut menghasilkan laporan harian (r1 : Report, reportType = DailyReservation) yang merangkum catatan reservasi hari tersebut (FR-11).

> *[Gambar 8.3 Object Diagram Snapshot 8.3b — Pembatalan Pemesanan oleh Administrator dan Pembuatan Laporan Harian.]*

---

## 9. Behavioral Models

Bagian Behavioral Models memodelkan perilaku dinamis dari sistem usulan (to-be system) BINUS Sports Facility Booking System menggunakan notasi UML 2.5 berdasarkan kerangka Dennis, Wixom, & Tegarden. Model perilaku ini menjabarkan bagaimana keempat aktor dan lima kelas domain dari Structural Models (User, SportsFacility, Schedule, Booking, dan Report) saling berinteraksi menjalankan 11 use case (UC-01 s.d. UC-11) guna memenuhi seluruh 12 Functional Requirements (FR-01 s.d. FR-12) dan 6 kategori Non-Functional Requirements. Pemodelan disusun dalam empat artefak yang saling terverifikasi, yaitu Sequence Diagrams, Communication Diagrams, Behavioral-State Machines, dan CRUDE Matrix.

### 9.1 Sequence Diagrams

Sequence Diagrams menggambarkan urutan kronologis pengiriman pesan dan pemanggilan method antar-aktor serta antar-objek kelas dari waktu ke waktu. Untuk mencakup skenario inti yang paling kompleks dan berisiko tinggi pada sistem reservasi, dirancang tiga Sequence Diagram utama yang secara keseluruhan merepresentasikan 9 dari 11 use case (UC-02 s.d. UC-06 serta UC-08 s.d. UC-11) dan seluruh aturan bisnis reservasi.

> *[Gambar 9.1a Sequence Diagram untuk skenario pemesanan lapangan (UC-03, UC-04, dan UC-05).]*

Gambar 9.1a memodelkan alur pemesanan lapangan oleh RegisteredUser yang telah memiliki sesi autentikasi aktif (prasyarat UC-01 dengan masa berlaku sesi 24 jam sesuai NFR Security). Alur diawali dengan pemilihan lapangan dan tanggal melalui selectFacilityAndDate() sehingga :SportsFacility dan :Schedule mengembalikan daftar slot kosong pukul 06:00–19:00 (UC-02 / FR-02). Ketika pengguna menekan tombol pesan (requestBooking()), objek :Booking langsung dibuat berstatus awal Pending melalui createBooking(), lalu mengunci slot sementara melalui lockSlot() sebagai mekanisme concurrency control (NFR Reliability) guna mencegah double booking saat terjadi permintaan bersamaan. Setelah itu, validateBookingRules() memeriksa batas jam operasional 06:00–19:00 (FR-03), ketersediaan slot (FR-04), dan pembatasan satu lapangan per slot waktu per pengguna (FR-05). Melalui fragmen alt, apabila validasi berhasil, sistem menampilkan ringkasan konfirmasi (FR-12) dan—setelah pengguna menyetujui (submitConfirmation())—mengubah status menjadi Confirmed serta memperbarui jadwal menjadi Booked melalui updateSlotStatus(Booked) (UC-05 / FR-07). Keseluruhan interaksi sisi pengguna hanya memerlukan tiga aksi langsung sehingga memenuhi NFR Usability (maksimal 5 langkah sejak login). Sebaliknya, pada cabang [else], status pesanan diubah ke Rejected, kunci slot segera dilepas lewat releaseSlotLock(), dan pesan kesalahan yang jelas dikembalikan kepada pengguna.

> *[Gambar 9.1b Sequence Diagram untuk pembatalan mandiri oleh pengguna (UC-06) dan pengelolaan catatan pemesanan oleh Administrator (UC-09, UC-10, dan UC-05).]*

Gambar 9.1b menggunakan fragmen alt tingkat atas untuk memisahkan secara tegas aturan bisnis dan pemisahan hak akses antara pembatalan mandiri oleh RegisteredUser (UC-06) dengan pengelolaan catatan pemesanan oleh Administrator (UC-09 dan UC-10). Pada jalur pengguna, :Booking menarik jadwal dari :Schedule untuk memverifikasi syarat waktu [currentTime < startTime] (FR-06); pembatalan sebelum jam bermain mengubah status pesanan menjadi Cancelled dan otomatis membuka kembali slot menjadi Available (UC-05 / FR-07), sedangkan permintaan setelah waktu mulai ditolak. Pada jalur Administrator, fragmen alt menegakkan aturan akuntabilitas FR-10 berupa syarat wajib [reason != null] baik saat memindahkan jadwal (modifyByAdmin() yang melepas slot lama dan mengunci slot baru) maupun saat membatalkan pesanan (cancelByAdmin()), dengan pencatatan actionReason dan modifiedBy (UC-10). Apabila kolom alasan dikosongkan ([else: reason == null]), sistem langsung menolak operasi tersebut.

> *[Gambar 9.1c Sequence Diagram untuk pengelolaan fasilitas/jadwal (UC-08) serta pembuatan dan penyampaian laporan operasional (UC-11).]*

Gambar 9.1c memodelkan dua proses administratif inti pada sistem. Pada bagian pertama (UC-08), Administrator menggunakan panel in-web CRUD (FR-09 dan NFR Maintainability) tanpa modifikasi kode untuk menambah atau memperbarui fasilitas (addFacility() / updateFacility()) beserta pengaturan slot jam operasionalnya (setOperatingSchedule()), maupun mengubah status lapangan ke Maintenance, Cleaning, atau Inactive melalui setStatus() yang secara otomatis memblokir slot terkait pada :Schedule (updateSlotStatus(Blocked)). Pada bagian kedua (UC-11 / FR-11), ketika Administrator memicu pembuatan laporan, objek :Report menghimpun daftar fasilitas dan jam operasional dari :SportsFacility, kapasitas slot dari :Schedule, serta riwayat reservasi periode terpilih dari :Booking guna menghitung total reservasi harian atau persentase utilisasi bulanan (generateDailyReport() / generateMonthlyUtilization()), mengekspor berkas ringkasan (exportSummary()), dan menyampaikannya kepada FacilityManager.

### 9.2 Communication Diagrams

Communication Diagrams menyajikan pandangan struktural yang bersifat isomorfik (konversi 1-ke-1) terhadap dua Sequence Diagram inti pada sub-bab 9.1, yaitu skenario pemesanan lapangan (9.1a) serta pembatalan dan pengelolaan reservasi (9.1b). Alih-alih menonjolkan urutan waktu vertikal, diagram ini memvisualisasikan topologi jaringan asosiasi (association links) antar-objek beserta penomoran pesan hierarkis (1, 1.1, 1.2, dst.), arah panah pesan, dan kondisi penjaga (guard conditions) dalam tanda kurung siku.

> *[Gambar 9.2a Communication Diagram untuk skenario pemesanan lapangan (UC-03, UC-04, dan UC-05).]*

Gambar 9.2a mempertahankan seluruh 19 pesan bernomor identik dengan Gambar 9.1a pada empat entitas yang berinteraksi. Struktur jejaring ini memperlihatkan secara jelas pemisahan tanggung jawab antar-kelas: jalur :RegisteredUser — :SportsFacility — :Schedule (pesan 1 s.d. 1.3) khusus melayani pencarian ketersediaan jadwal awal, sehingga :SportsFacility tidak memiliki ketergantungan pesan langsung dengan :Booking. Seluruh transaksi reservasi, transisi status internal (pesan 2.1, 2.4, 3.1, 2.6 pada self-link), penguncian slot, dan pembaruan status jadwal terkonsentrasi pada poros :RegisteredUser — :Booking — :Schedule dengan percabangan [valid] dan [else].

> *[Gambar 9.2b Communication Diagram untuk pembatalan mandiri dan pengelolaan catatan pemesanan (UC-06, UC-09, UC-10, dan UC-05).]*

Gambar 9.2b memetakan seluruh 19 pesan dari Gambar 9.1b dalam pola hub terpusat pada objek :Booking. Pola keterhubungan ini membuktikan penerapan kontrol integritas data dan keamanan akses: baik :RegisteredUser maupun :Administrator tidak dapat mengubah status slot :Schedule secara langsung. Seluruh permintaan pembatalan (pesan 1 s.d. 1.7) maupun modifikasi/pembatalan oleh admin (pesan 2 s.d. 2.10) wajib melewati validasi terpusat pada :Booking—yaitu verifikasi batas waktu [currentTime < startTime] (FR-06) atau kewajiban pencatatan alasan [reason != null] (FR-10)—sebelum :Booking memerintahkan :Schedule untuk memperbarui ketersediaan slot secara otomatis (FR-07).

### 9.3 Behavioral-State Machines

Behavioral-State Machines memodelkan siklus hidup perubahan status internal dari kelas domain yang memiliki transisi status kompleks, yaitu kelas Booking (6 nilai bookingStatus) dan kelas SportsFacility (4 nilai status). Setiap status, pemicu (event), syarat transisi (guard condition), serta aksi internal (entry / do) diselaraskan langsung dengan atribut Enum dan daftar method pada Class Diagram (Section 8).

> *[Gambar 9.3a Behavioral-State Machine untuk kelas Booking (FR-03 s.d. FR-07, FR-10, dan FR-12).]*

Berdasarkan Gambar 9.3a, objek Booking diinstansiasi ke status Pending saat createBooking() dipanggil, segera menjalankan lockSlot() saat masuk dan mengevaluasi aturan bisnis melalui validateBookingRules(). Jika melanggar FR-03, FR-04, atau FR-05, pesanan berpindah ke Rejected dengan melepas kunci slot (releaseSlotLock()) hingga berakhir; begitu pula jika pengguna batal menyetujui pada layar konfirmasi FR-12 ([user declines confirmation]), status berpindah ke Cancelled sembari melepas kunci slot. Apabila valid dan disetujui lewat confirmBooking(), pesanan masuk ke Confirmed dengan aksi otomatis updateSlotStatus(Booked). Dari Confirmed, pesanan memiliki tiga transisi akhir dan siklik: (1) pindah sementara ke Modified bila diubah admin lewat modifyByAdmin() dengan syarat [reason != null] untuk menyimpan actionReason dan memperbarui slot sebelum kembali aktif sebagai Confirmed; (2) berpindah ke Cancelled lewat cancelByUser() sebelum jam mulai atau cancelByAdmin() dengan alasan wajib, yang otomatis mengembalikan slot ke Available; serta (3) berpindah ke Completed saat waktu bermain selesai ([currentTime >= endTime]) untuk diarsipkan ke riwayat pemesanan (FR-08) dan data utilisasi (FR-11).

> *[Gambar 9.3b Behavioral-State Machine untuk kelas SportsFacility (FR-09 dan NFR Maintainability).]*

Gambar 9.3b memodelkan pengelolaan siklus hidup fasilitas olahraga oleh Administrator melalui panel in-web CRUD (UC-08 / FR-09). Setiap fasilitas baru yang didaftarkan melalui addFacility() langsung berstatus Active dengan jadwal operasional standar 06:00–19:00, serta mendukung pembaruan detail maupun jam operasional melalui self-transition tanpa menonaktifkan lapangan. Untuk kebutuhan perawatan atau pembersihan berkala (FR-09), admin dapat mengalihkan status ke Maintenance atau Cleaning yang secara otomatis memblokir slot jadwal (updateSlotStatus(Blocked)), lalu mengembalikannya ke Active setelah selesai. Penonaktifan jangka panjang diterapkan sebagai soft delete melalui status Inactive (yang tetap menjaga integritas riwayat dan laporan utilisasi bulanan serta dapat diaktifkan kembali), sedangkan transisi menuju Final State bersifat opsional apabila fasilitas dibongkar permanen oleh institusi.

### 9.4 CRUDE Matrix

CRUDE Matrix berfungsi sebagai instrumen verifikasi konsistensi silang (cross-model verification) yang memetakan seluruh 11 use case dari Section 7 terhadap kelima kelas domain pada Section 8. Setiap sel pada Tabel 9.1 menunjukkan operasi yang dieksekusi sistem terhadap objek kelas terkait saat use case dipicu oleh aktor, yakni C (Create — membuat objek baru), R (Read — membaca atribut/data), U (Update — memperbarui nilai atribut/status), D (Delete — menghapus data secara permanen), dan E (Execute — menjalankan method logika bisnis milik kelas tersebut). Tanda strip (—) menandakan tidak terdapat interaksi langsung antara use case dan kelas pada sel tersebut.

**Tabel 9.1 CRUDE Matrix Interaksi 11 Use Case terhadap 5 Domain Class**

| Kode & Nama Use Case | User | SportsFacility | Schedule | Booking | Report |
| --- | --- | --- | --- | --- | --- |
| UC-01 Authenticate User | C, R, U, E | — | — | — | — |
| UC-02 View Facility Availability | — | R, E | R, E | — | — |
| UC-03 Book Sports Facility | R | R, E | R, E | C, R, U, E | — |
| UC-04 Confirm Booking | — | R | R | R, U, E | — |
| UC-05 Update Facility Availability | — | R | R, U, E | R | — |
| UC-06 Cancel Booking | R | — | R | R, U, E | — |
| UC-07 View Booking History | R, E | R | R | R | — |
| UC-08 Manage Facilities & Schedules | R | C, R, U, E | C, R, U, D, E | R | — |
| UC-09 Manage Booking Records | R | R | R | R, U, E | — |
| UC-10 Record Mod./Cancel. Reason | R | — | — | R, U | — |
| UC-11 Generate Reports | R | R | R | R | C, R, E |

Hasil evaluasi kelengkapan vertikal (per kolom kelas) dan horizontal (per baris use case) pada Tabel 9.1 mengonfirmasi empat hal utama:

- Kelulusan Uji Kelengkapan CRUDE: Seluruh lima kelas domain (User, SportsFacility, Schedule, Booking, dan Report) masing-masing memiliki minimal satu operasi Create (C), Read (R), dan Execute (E), sehingga tidak terdapat kelas yang terisolasi atau tidak memiliki sumber penciptaan data.
- Pembuatan Otomatis Profil Pengguna pada UC-01: Operasi C pada kelas User dipenuhi melalui mekanisme just-in-time provisioning ketika civitas akademika pertama kali masuk menggunakan BINUS ID / Microsoft SSO (selaras dengan Business Requirements poin 1), diikuti pembacaan hak akses (R), pembaruan sessionExpiry 24 jam (U), serta eksekusi autentikasi dan 2FA/Passkey (E).
- Pemisahan Tanggung Jawab Transaksi Booking: Penciptaan draf dan validasi aturan bisnis (C, R, U, E pada Booking) ditangani di UC-03, konfirmasi status menjadi Confirmed dipisahkan ke UC-04 (FR-12), dan pembaruan status slot Schedule (U) dipusatkan pada UC-05 (FR-07) agar dapat digunakan ulang secara konsisten oleh UC-03, UC-06, dan UC-09.
- Penerapan Soft Delete vs. Hard Delete: Operasi penghapusan permanen (D) secara sengaja hanya muncul satu kali pada kelas Schedule di UC-08 untuk menghapus slot kosong (Available) di luar jam operasional baru saat jam buka diperpendek. Sebaliknya, Booking dan SportsFacility menerapkan soft delete melalui perubahan status (U ke Cancelled atau Inactive) agar riwayat pemesanan (FR-08), jejak audit alasan admin (FR-10), serta akurasi laporan utilisasi bulanan (FR-11) tetap terjaga; adapun Report bersifat read-only snapshot sehingga tidak memiliki operasi U maupun D.

---

## 10. Appendices

### Lampiran A: Hasil Survei Kebutuhan dan Validasi Pengguna

### A.1 Metodologi Pengumpulan Data dan Profil Responden

Sebagai bagian dari kegiatan requirement elicitation dan validasi kebutuhan sistem (confirmatory survey), tim menyebarkan kuesioner daring melalui Google Forms pada tanggal 11–13 Desember 2026 kepada civitas akademika BINUS @Malang. Instrumen survei terdiri atas 13 pertanyaan yang terbagi ke dalam 4 bagian: profil dan minat fasilitas (Q1–Q3), evaluasi kendala reservasi manual (Q4–Q5), validasi fitur utama dan aturan bisnis (Q6–Q9), serta kemudahan penggunaan, keamanan, dan saran pengembangan lanjutan (Q10–Q13). Total responden yang berpartisipasi hingga penutupan formulir sebanyak 16 responden (n = 16), dengan seluruh responden (100%) berstatus Mahasiswa (Student) BINUS @Malang.

Catatan Keterbatasan Sampel: Pengumpulan data primer pada tahap analisis ini dilakukan murni melalui kuesioner daring tanpa wawancara tatap muka, dan seluruh responden yang mengisi berasal dari segmen mahasiswa sebagai kelompok pengguna potensial terbesar. Dengan demikian, data survei ini memvalidasi secara langsung kebutuhan dari perspektif pengguna akhir (end users), sedangkan kebutuhan fungsional sisi pengelola (Sports Facility Administrator dan Facility Manager pada FR-09 s.d. FR-11) dirumuskan berdasarkan analisis 9 aturan bisnis serta dokumen spesifikasi proyek, dan direncanakan untuk divalidasi kembali bersama Facility Manager sebelum memasuki tahap implementasi.

> *[Gambar A.1 Profil Minat Penggunaan 4 Fasilitas Olahraga (Q2) dan Perkiraan Frekuensi Penggunaan (Q3), n = 16.]*

Berdasarkan Gambar A.1, fasilitas Badminton Court mencatat minat tertinggi secara signifikan yakni 93,8% (15 dari 16 responden), diikuti Basketball Court dan Volleyball Court yang masing-masing diminati oleh 43,8% (7 responden), serta Futsal Court sebesar 37,5% (6 responden). Dari sisi frekuensi, 43,8% responden memperkirakan akan menggunakan fasilitas olahraga secara rutin setiap minggu (18,8% lebih dari 2 kali/minggu dan 25,0% sebanyak 1–2 kali/minggu), 25,0% sebanyak 1–2 kali/bulan, serta 31,3% pada kesempatan tertentu. Tingginya konsentrasi minat pada lapangan tertentu khususnya bulu tangkis mengonfirmasi tingginya potensi antrean dan konflik jadwal apabila pengelolaan tetap dilakukan secara manual.

### A.2 Validasi Kendala Proses Manual dan Kebutuhan Fitur Utama

> *[Gambar A.2 Perbandingan Kendala Proses Reservasi Manual (Q4) dengan Fitur Utama yang Dinilai Penting (Q6), n = 16.]*

Hasil pada Gambar A.2 menunjukkan kesesuaian yang sangat kuat antara masalah di bagian Business Need dengan fitur inti pada Functional Requirements. Sebanyak 93,8% responden (15/16) mengidentifikasi risiko bentrok jadwal atau pemesanan ganda (double booking) sebagai kendala terbesar pada proses manual, disusul kesulitan mengecek ketersediaan lapangan secara real-time (68,8%) dan proses pengajuan serta konfirmasi yang memakan waktu lama (68,8%). Sejalan dengan kendala tersebut, 100% responden (16/16) menilai pencegahan bentrok jadwal otomatis (FR-04) dan layar konfirmasi sebelum persetujuan (FR-12) sebagai fitur penting, diikuti pengecekan ketersediaan real-time (93,8%; FR-02), pembatalan mandiri (93,8%; FR-06), serta halaman riwayat pemesanan (81,3%; FR-08).

### A.3 Validasi Tingkat Kebutuhan, Aturan Bisnis, dan Kebutuhan Non-Fungsional (NFR)

> *[Gambar A.3 Distribusi Skala Likert (1–5) dan Skor Rata-Rata Validasi Kebutuhan, Aturan Bisnis, serta NFR (Q5, Q7–Q9, Q11–Q12), n = 16.]*

**Tabel A.1 Ringkasan Statistik Deskriptif Validasi Skala Likert (1–5, n = 16)**

| Pertanyaan & Aspek Validasi | Pemetaan Proposal | Mean | SD | Positif (4–5) | Status |
| --- | --- | --- | --- | --- | --- |
| Q5. Tingkat kebutuhan sistem digital terpusat | Business Need & 5.3 End Users | 4,31 | 0,87 | 87,5% (14/16) | Tervalidasi |
| Q7. Durasi 1 jam/slot (06:00–19:00) | FR-03 & Business Rules | 4,44 | 0,63 | 93,8% (15/16) | Tervalidasi |
| Q8. Batas 1 fasilitas per slot waktu | FR-05 (One Booking/Slot) | 4,38 | 0,72 | 87,5% (14/16) | Tervalidasi |
| Q9. Pembatalan sebelum jadwal dimulai | FR-06 (Cancel Booking) | 4,38 | 0,89 | 87,5% (14/16) | Tervalidasi |
| Q11. Alur ringkas ≤5 langkah & pesan error jelas | NFR Usability | 4,69 | 0,60 | 93,8% (15/16) | Tervalidasi Kuat |
| Q12. Keamanan (Enkripsi, 2FA/Passkey, CAPTCHA) | NFR Security & 5.1 Tech | 4,75 | 0,58 | 93,8% (15/16) | Tervalidasi Kuat |

Seluruh indikator skala Likert pada Tabel A.1 memperoleh skor rata-rata di atas 4,30 dari 5,00 dengan tingkat persetujuan positif (skor 4–5) antara 87,5% hingga 93,8%. Menariknya, dua skor tertinggi muncul pada aspek non-fungsional, yaitu keamanan akun dan pencegahan bot (Q12, rata-rata 4,75; SD = 0,58) serta keringkasan alur pemesanan maksimal 5 langkah dengan pesan kesalahan yang jelas (Q11, rata-rata 4,69; SD = 0,60). Temuan ini secara langsung memvalidasi keputusan revisi Workplan untuk menambah alokasi waktu pada Desain Keamanan (+2 hari), Desain UI/UX (+2 hari), dan pengujian sistem.

> *[Gambar A.4 Preferensi Metode Login dan Akses Perangkat Responden (Q10), n = 16.]*

Pada Gambar A.4, mayoritas mutlak responden sebesar 87,5% (14/16) memilih metode masuk menggunakan BINUS ID / akun Microsoft melalui mobile browser atau web, sementara hanya 6,3% (1 responden) yang memilih akun pribadi terpisah dan 6,3% (1 responden) memilih pencatatan manual. Hasil ini mengonfirmasi ketepatan spesifikasi autentikasi pada FR-01, NFR Usability, serta analisis Compatibility pada Section 5.1.

### A.4 Sintesis Saran Pengembangan Tahap Lanjutan (Future Enhancement — Q13)

Pada pertanyaan terbuka opsional Q13, sebanyak 7 dari 16 responden memberikan isian teks (9 responden lainnya mengosongkan atau mengisi tanda hubung). Setelah menyaring 2 respons yang menyatakan kebutuhan sudah tercakup lengkap dan 1 respons non-serius, diperoleh 3 tema masukan konstruktif. Sesuai prinsip pengendalian ruang lingkup (scope freeze pada 12 FR dan 6 NFR untuk rilis pertama), ketiga masukan ini didokumentasikan pada Tabel A.2 sebagai rekomendasi pengembangan tahap lanjutan (future enhancement).

**Tabel A.2 Rekapitulasi Saran Pengembangan Tahap Lanjutan (Q13)**

| Tema Usulan | Frekuensi | Ringkasan Masukan Responden | Rekomendasi Tindak Lanjut |
| --- | --- | --- | --- |
| Pengingat Keamanan Akun Berkala | 2 responden | Pengingat rutin penggantian kata sandi dan verifikasi email setiap 1–2 bulan sekali serta dorongan aktivasi 2FA saat login untuk memitigasi risiko kebocoran akun. | Pengayaan NFR Security pada pembaruan pasca-rilis (Fase 2) selaras dengan kebijakan IT BINUS. |
| Auto-Generate Barcode / QR Code | 1 responden | Pembuatan kode barcode atau QR otomatis setelah pemesanan berhasil untuk mempermudah verifikasi akses saat datang ke lapangan. | Integrasi fitur check-in lapangan berbasis QR Code pada pengembangan tahap lanjutan. |
| Pratinjau Foto Kondisi Lapangan | 1 responden | Menampilkan galeri foto kondisi tiap fasilitas atau ruangan olahraga agar pengguna dapat melihat kondisi lapangan sebelum memesan. | Penambahan media foto fasilitas pada halaman cek ketersediaan (FR-02) di iterasi berikutnya. |
