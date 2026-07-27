# Клъстери от ключови думи

Front-end приложение (без база данни), което групира ключови думи по search
intent чрез Claude API. API ключът стои само на сървъра (Vercel serverless
функция) — никога не се вижда в браузъра.

## Архитектура

```
Браузър (React)  ──POST /api/cluster──▶  Vercel функция  ──▶  Anthropic API
     ▲                                    (държи ключа)          │
     └───────────  JSON с клъстери  ◀──────────────────────────────┘
```

Няма база данни. Няма localStorage. Всичко живее в React state по време на сесията.

## Публикуване на реален линк (безплатно, ключът е защитен)

Трябва ти безплатен акаунт в GitHub и Vercel, и Anthropic API ключ.

1. Качи папката в нов GitHub репозиторий.
2. Влез в https://vercel.com → **Add New → Project** → избери репозиторийто.
3. Vercel сам разпознава Vite. Преди Deploy отвори **Environment Variables** и добави:
   - Име: `ANTHROPIC_API_KEY`
   - Стойност: твоят ключ (от https://console.anthropic.com)
4. Натисни **Deploy**. След минута получаваш публичен URL (напр. `https://keyword-clusters.vercel.app`).

Готово — линкът е публичен, всеки може да го ползва, а ключът остава скрит в
сървърната среда на Vercel.

## Защо това е безопасно

- Ключът е в environment variable на Vercel, не в кода и не в браузъра.
- Front-end-ът вика само `/api/cluster` — вижда се единствено твоят endpoint.
- Функцията има лимит (макс. 150 думи) срещу злоупотреба.

> Съвет: за публичен демо линк използвай API ключ с зададен spending limit в
> Anthropic console, за да контролираш разхода.

## Локално стартиране

```bash
npm install
npm i -g vercel
vercel dev        # стартира и front-end-а, и /api функцията заедно
```

(`npm run dev` сам по себе си пуска само front-end-а — тогава `/api/cluster`
няма да отговаря. За пълен локален тест ползвай `vercel dev`.)
