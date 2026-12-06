# Nova X1 launch dashboard

A simple website with four tabs: Marketing, Comments, Network and Plan.

## Run it on localhost

Open Terminal (any folder is fine) and paste this one line:

```
python3 -m http.server 8000 --directory "/Users/4vi/Desktop/debraj class thing/final_submission/dashboard"
```

Then open http://localhost:8000 in your browser. Press Ctrl + C in Terminal to stop it.

If port 8000 is busy, change both 8000s to 8080.

You can also just double-click `index.html`. Everything it needs is in this folder, so it works offline.

## Files

- `index.html`: the page
- `style.css`: the look
- `app.js`: the charts, filters and tables
- `data.js`: all the numbers, taken from the notebook's output files
- `chart.umd.js`: the Chart.js library (v4.4.4), included so no internet is needed

## Hosting later

Upload all six files together to any static host, such as GitHub Pages, Netlify or Vercel. No server code is needed.
