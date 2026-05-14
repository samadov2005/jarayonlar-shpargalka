# Jarayonlar tadqiqoti savol-javob platformasi

Static web platforma. Word fayldagi savollar, qidiruv, nazariy javoblar va amaliy masalalarning qadamli yechimlari `public` papkada joylashgan.

## Lokal ochish

```powershell
python -m http.server 8090 --directory public
```

Brauzerda:

```text
http://127.0.0.1:8090
```

## Netlify deploy

1. Netlify hisobiga kiring.
2. Saytni GitHub repo orqali ulang yoki `public` papkani Netlify Drop ga tashlang.
3. Agar repo orqali deploy qilinsa:
   - Build command: bo‘sh qoldiriladi
   - Publish directory: `public`

`netlify.toml` publish papkani avtomatik `public` qilib ko‘rsatadi.

## Fayllar

- `public/index.html` - asosiy sahifa
- `public/styles.css` - responsive dizayn
- `public/app.js` - qidiruv va javob ko‘rsatish logikasi
- `public/questions.js` - savollar bazasi
- `public/solutions.js` - amaliy masalalarning qadamli yechimlari
- `public/assets/` - Word fayldan olingan rasmli shartlar
