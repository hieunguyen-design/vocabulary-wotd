const puppeteer = require('puppeteer');
const fs = require('fs').promises;

const WOTD_URL = 'https://www.vocabulary.com/word-of-the-day/';

/**
 * Scrapes the Word of the Day from vocabulary.com.
 */
async function scrapeWordOfTheDay() {
  console.log('Launching browser...');
  // The '--no-sandbox' flag is required to run Puppeteer in a containerized environment like GitHub Actions.
  const browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();

  try {
    console.log(`Navigating to ${WOTD_URL}...`);
    await page.goto(WOTD_URL, { waitUntil: 'networkidle2' });

    console.log('Waiting for word of the day content to load...');
    // This selector targets the container for the word of the day.
    const cardSelector = '.word-of-the-day';
    await page.waitForSelector(cardSelector);

    // More specific selectors for the word and usage.
    const wordSelector = 'a.word-of-the-day';
    const usageSelector = 'p.txt-wod-usage';

    console.log('Extracting word and usage...');
    const word = await page.$eval(wordSelector, (el) => el.textContent.trim());
    const usage = await page.$eval(usageSelector, (el) => el.textContent.trim());

    const wotd = {
      word,
      usage,
      date: new Date().toISOString(),
    };

    const htmlContent = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Word of the Day</title>
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap');
      body {
        font-family:
          'Inter',
          -apple-system,
          BlinkMacSystemFont,
          'Segoe UI',
          Roboto,
          Helvetica,
          Arial,
          sans-serif;
        background-color: #f7f8fa;
        color: #555;
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 100vh;
        margin: 0;
        padding: 2rem;
        box-sizing: border-box;
        transition: background-color 0.3s ease, color 0.3s ease;
      }
      .container {
        background: #fff;
        padding: 3rem;
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.08);
        max-width: 600px;
        width: 100%;
        text-align: center;
        transition: background 0.3s ease, box-shadow 0.3s ease;
      }
      h1 {
        color: #888;
        font-size: 1rem;
        font-weight: 400;
        text-transform: uppercase;
        letter-spacing: 2px;
        margin-bottom: 1rem;
      }
      h2 {
        color: #222;
        font-size: 3rem;
        font-weight: 700;
        margin: 0 0 1.5rem 0;
      }
      p {
        color: #444;
        font-size: 1.1rem;
        line-height: 1.7;
      }
      .theme-toggle-container {
        position: fixed;
        bottom: 2rem;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        gap: 0.5rem;
        background: rgba(255, 255, 255, 0.8);
        padding: 0.4rem;
        border-radius: 30px;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
        backdrop-filter: blur(8px);
        z-index: 1000;
        border: 1px solid rgba(0, 0, 0, 0.05);
      }
      .theme-btn {
        background: transparent;
        border: none;
        color: #555;
        padding: 0.5rem 1rem;
        border-radius: 20px;
        cursor: pointer;
        font-family: inherit;
        font-size: 0.9rem;
        font-weight: 500;
        transition: all 0.2s ease;
      }
      .theme-btn:hover {
        background: rgba(0, 0, 0, 0.05);
        color: #222;
      }
      .theme-btn.active {
        background: #222;
        color: #fff;
      }
      body.dark-mode {
        background-color: #121212;
        color: #e0e0e0;
      }
      body.dark-mode .container {
        background: #1e1e1e;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
      }
      body.dark-mode h1 {
        color: #999;
      }
      body.dark-mode h2 {
        color: #f9f9f9;
      }
      body.dark-mode p {
        color: #ccc;
      }
      body.dark-mode .theme-toggle-container {
        background: rgba(30, 30, 30, 0.8);
        border-color: rgba(255, 255, 255, 0.1);
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
      }
      body.dark-mode .theme-btn {
        color: #aaa;
      }
      body.dark-mode .theme-btn:hover {
        background: rgba(255, 255, 255, 0.1);
        color: #fff;
      }
      body.dark-mode .theme-btn.active {
        background: #f9f9f9;
        color: #121212;
      }
    </style>
  </head>
  <body>
    <div class="container">
      <h1>Word of the Day</h1>
      <h2 id="word">${word}</h2>
      <p id="usage">${usage}</p>
    </div>
    
    <div class="theme-toggle-container">
      <button id="day-btn" class="theme-btn active" onclick="setTheme('light')">Day Mode</button>
      <button id="dark-btn" class="theme-btn" onclick="setTheme('dark')">Dark Mode</button>
    </div>

    <script>
      function setTheme(mode) {
        const dayBtn = document.getElementById('day-btn');
        const darkBtn = document.getElementById('dark-btn');
        if (mode === 'dark') {
          document.body.classList.add('dark-mode');
          darkBtn.classList.add('active');
          dayBtn.classList.remove('active');
          localStorage.setItem('theme', 'dark');
        } else {
          document.body.classList.remove('dark-mode');
          dayBtn.classList.add('active');
          darkBtn.classList.remove('active');
          localStorage.setItem('theme', 'light');
        }
      }

      // Initialize theme on load
      const savedTheme = localStorage.getItem('theme') || 'light';
      setTheme(savedTheme);

      async function fetchWordOfTheDay() {
        try {
          const response = await fetch('wotd.json');
          if (!response.ok) {
            throw new Error(\`HTTP error! status: \${response.status}\`);
          }
          const data = await response.json();
          if (data.word) document.getElementById('word').textContent = data.word;
          if (data.usage) document.getElementById('usage').textContent = data.usage;
        } catch (error) {
          console.error('Error fetching word of the day:', error);
        }
      }
      fetchWordOfTheDay();
    </script>
  </body>
</html>`;

    await fs.writeFile('wotd.json', JSON.stringify(wotd, null, 2));
    await fs.writeFile('index.html', htmlContent);

    console.log('Successfully scraped and saved the Word of the Day to wotd.json and index.html.');
    console.log(`Word of the Day: ${word}`);
    console.log(`Usage: ${usage}`);
  } catch (error) {
    console.error('An error occurred during scraping:', error);

    // Save the HTML of the page for debugging.
    const html = await page.content();
    await fs.writeFile('error.html', html);
    console.error('Saved page HTML to `error.html` for debugging.');

    process.exit(1);
  } finally {
    console.log('Closing browser...');
    await browser.close();
  }
}

scrapeWordOfTheDay();
