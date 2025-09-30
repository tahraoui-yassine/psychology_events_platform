import { jsxRenderer } from 'hono/jsx-renderer'

export const renderer = jsxRenderer(({ children }) => {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>منصة الفعاليات النفسية الأكاديمية - Psychology Events Platform</title>
        <meta name="description" content="منصة متخصصة للإعلان عن المؤتمرات والملتقيات الأكاديمية في علم النفس" />
        
        {/* Tailwind CSS */}
        <script src="https://cdn.tailwindcss.com"></script>
        <script dangerouslySetInnerHTML={{
          __html: `
            tailwind.config = {
              theme: {
                extend: {
                  fontFamily: {
                    'arabic': ['Noto Sans Arabic', 'Arial', 'sans-serif']
                  }
                }
              }
            }
          `
        }} />
        
        {/* Google Fonts for Arabic */}
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
        
        {/* Custom CSS */}
        <link href="/static/style.css" rel="stylesheet" />
        
        {/* Favicon */}
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🧠</text></svg>" />
        
        <style dangerouslySetInnerHTML={{
          __html: `
            body {
              font-family: 'Noto Sans Arabic', Arial, sans-serif;
            }
            .rtl-text {
              direction: rtl;
              text-align: right;
            }
          `
        }} />
      </head>
      <body class="font-arabic rtl-text">
        {children}
      </body>
    </html>
  )
})
