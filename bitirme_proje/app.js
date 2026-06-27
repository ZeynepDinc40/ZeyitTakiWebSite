const express = require('express');
const sql = require('mssql');
const cors = require('cors');
const crypto = require('crypto');

const app = express();

app.use(express.json());
app.use(cors());

// ---------------------------
// SQL BAĞLANTI
// ---------------------------
const config = {
    user: 'sa',
    password: '123',
    server: 'localhost',
    database: 'ZeyitTakiDB',
    options: {
        encrypt: false,
        trustServerCertificate: true
    }
};

let poolPromise = sql.connect(config);

// ---------------------------
// ANA SAYFA
// ---------------------------
app.get('/', (req, res) => {
    res.send("✅ API çalışıyor");
});

// ---------------------------
// ÜYE KAYIT
// ---------------------------
app.post('/kaydet', async (req, res) => {
    try {
        const gizliSifre = crypto
            .createHash('sha256')
            .update(req.body.sifre)
            .digest('hex');

        let pool = await poolPromise;

        await pool.request()
            .input('isim', sql.NVarChar, req.body.isim)
            .input('mail', sql.NVarChar, req.body.mail)
            .input('sifre', sql.NVarChar, gizliSifre)
            .query(`
                INSERT INTO Kullanicilar (KullaniciAdi, Eposta, Sifre)
                VALUES (@isim, @mail, @sifre)
            `);

        res.send("Kullanıcı eklendi");
    } catch (err) {
        console.log(err);
        res.status(500).send("Kayıt hatası");
    }
});

// ---------------------------
// ADRES EKLE
// ---------------------------
app.post('/adres-ekle', async (req, res) => {
    try {
        const { kullanici_id, adresBaslik, sehir, ilce, tamAdres } = req.body;

        let pool = await poolPromise;

        await pool.request()
            .input('kullanici_id', sql.Int, kullanici_id)
            .input('adresBaslik', sql.NVarChar, adresBaslik)
            .input('sehir', sql.NVarChar, sehir)
            .input('ilce', sql.NVarChar, ilce)
            .input('tamAdres', sql.NVarChar, tamAdres)
            .query(`
                INSERT INTO Adresler
                (kullanici_id, adres_basligi, sehir, ilce, tam_adres)
                VALUES
                (@kullanici_id, @adresBaslik, @sehir, @ilce, @tamAdres)
            `);

        res.send("Adres eklendi");
    } catch (err) {
        console.log(err);
        res.status(500).send("Adres hatası");
    }
});

// ---------------------------
// SİPARİŞ VER
// ---------------------------
app.post('/siparis-ver', async (req, res) => {
    try {
        const {
            siparisId,
            toplamTutar,
            kargoTakipNo,
            kullanici_id,
            adresBaslik,
            sehir,
            ilce,
            tamAdres
        } = req.body;

        let pool = await poolPromise;

        await pool.request()
            .input('siparisId', sql.NVarChar, siparisId)
            .input('toplamTutar', sql.Decimal(10, 2), toplamTutar)
            .input('kargoTakipNo', sql.NVarChar, kargoTakipNo)
            .input('adresBaslik', sql.NVarChar, adresBaslik)
            .input('sehir', sql.NVarChar, sehir)
            .input('ilce', sql.NVarChar, ilce)
            .input('tamAdres', sql.NVarChar, tamAdres)
            .query(`
                INSERT INTO Siparisler
                (SiparisID, ToplamTutar, KargoTakipNo,
                 AdresBaslik, Sehir, Ilce, TamAdres,
                 SiparisTarihi, Durum)
                VALUES
                (@siparisId, @toplamTutar, @kargoTakipNo,
                 @adresBaslik, @sehir, @ilce, @tamAdres,
                 GETDATE(), 'Hazırlanıyor')
            `);

        res.send("Sipariş başarıyla oluşturuldu");
    } catch (err) {
        console.log(err);
        res.status(500).send("Sipariş hatası");
    }
});

// ---------------------------
// 🔥 ÜRÜN EKLE (YENİ EKLENDİ)
// ---------------------------
app.post('/urun-ekle', async (req, res) => {
    try {
        const { urunAdi, kategori, fiyat, stok } = req.body;

        let pool = await poolPromise;

        await pool.request()
            .input('urunAdi', sql.NVarChar, urunAdi)
            .input('kategori', sql.NVarChar, kategori)
            .input('fiyat', sql.Decimal(10,2), fiyat)
            .input('stok', sql.Int, stok)
            .query(`
                INSERT INTO Urunler (UrunAdi, Kategori, Fiyat, Stok)
                VALUES (@urunAdi, @kategori, @fiyat, @stok)
            `);

        res.send("Ürün eklendi");
    } catch (err) {
        console.log(err);
        res.status(500).send("Ürün ekleme hatası");
    }
});

// ---------------------------
// ÜRÜNLER
// ---------------------------
app.get('/urunler', async (req, res) => {
    try {
        let pool = await poolPromise;

        const result = await pool.request()
            .query("SELECT * FROM Urunler");

        res.json(result.recordset);
    } catch (err) {
        console.log(err);
        res.status(500).send("Ürün hatası");
    }
});

// ---------------------------
// ADRESLER (KULLANICIYA GÖRE)
// ---------------------------
app.get('/adresler/:kullanici_id', async (req, res) => {
    try {
        let pool = await poolPromise;

        const result = await pool.request()
            .input('kullanici_id', sql.Int, req.params.kullanici_id)
            .query(`
                SELECT * FROM Adresler
                WHERE kullanici_id = @kullanici_id
            `);

        res.json(result.recordset);
    } catch (err) {
        console.log(err);
        res.status(500).send("Adres liste hatası");
    }
});

// ---------------------------
// SERVER
// ---------------------------
app.listen(3000, () => {
    console.log("🚀 Sunucu 3000 portunda çalışıyor");
});