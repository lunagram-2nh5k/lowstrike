# Сборка LowStrike.apk в облаке (GitHub Actions)

Пакет приложения: **`com.chebustudio.lowstrike`**

## Шаги (без ПК и Android Studio)

1. Зайди на https://github.com и создай новый **репозиторий** (например, `lowstrike`).
2. Распакуй **`lowstrike-project.zip`** и загрузи содержимое папки **`lowstrike`** в репозиторий (важно: вместе со скрытой папкой **`.github/workflows/build-apk.yml`**).
   - Через Git с телефона/ПК:
     ```bash
     git init
     git add .
     git commit -m "LowStrike release"
     git branch -M main
     git remote add origin https://github.com/ТВОЙ_НИК/lowstrike.git
     git push -u origin main
     ```
3. Открой вкладку **Actions** в репозитории GitHub.
   - Если сборка не запустилась сама: нажми **Build LowStrike APK → Run workflow**.
4. Подожди ~2–3 минуты, открой завершённый запуск и скачай внизу файл **`LowStrike-APK`** (внутри будет готовый **`LowStrike.apk`**!).

## Что уже настроено внутри
- Пакет: `com.chebustudio.lowstrike`
- Название: `LowStrike`
- Иконка: автоматически нарезается из `public/cover.jpg`
- Полный экран без панели браузера и системных кнопок
- Горизонтальный режим (`sensorLandscape`)
- Работает 100% офлайн, без чужой рекламы
