# Gold (XAUUSD) Heatmap Tool

## Start here

Open GoldScope-Preview.html in Chrome or Edge. Gold chart requests OANDA:XAUUSD prices from TradingView. Choose 5m, 15m, 1H, 4H or 1D. The chart starts on India time. Use Open in TradingView if the chart is unavailable. Check its timestamp and market status before interpreting prices. Data may be delayed.

Statistics starts with sample data. Press Example CSV for the format, then Import hourly CSV to view your own UTC candles. Use at least two consecutive hours. The candle chart shows up to 150 recent bars and the heatmaps use the full date selection. Refresh or press Restore original data to clear the import. The import stays in this browser tab. It does not update the public website or supply order book data. Plotly requires internet access. Correlations are hidden for temporary imports.

## Liquidity demo

Select Liquidity demo to explore replay. It draws a synthetic order book using the browser canvas. No broker or exchange is connected. The UTC times and volume units are illustrative. The demo works offline in GoldScope-Preview.html.

Choose 15m, 30m or 60m to change the visible time window. Replay scrolls the shorter windows through the sample hour or reveals the full hour from left to right. Pause to inspect. Intensity changes only the colors. Trades toggles bubbles for trades of at least 23 units. Hover or tap a band to see depth at that price and the trade at that time. The price marker follows the most recent simulated trade. Green and red bars on the right show resting bids and asks on wide screens.

Select Statistics for the three Plotly heatmaps. The Hourly CSV link, data replacement instructions and optional updater apply only to Statistics. An hourly price file cannot recover order book snapshots or individual trades. A real implementation would need a licensed venue-specific depth and trade feed.

GoldScope is a static website. All 25,032 hourly candles and all comparison values are simulated for 2022–2025. The numbers are examples, including the last close. Nothing here shows live orders or liquidity. Educational only, not financial advice.

## Open it for the first time

Download GoldScope-Preview.html separately and double-click it while connected to the internet. It has a built-in copy of the sample data. Changes to the CSV files will only affect the project website. Plotly loads from a public CDN, so both versions need internet access.

## Publish free on GitHub Pages

1. Download GoldScope-Heatmap.zip. On Windows, right-click it and select Extract All. Open the extracted folder.
2. Sign up at https://github.com and verify your email. Sign in.
3. Go to https://github.com/new. A repository is a folder for your project on GitHub. Name it gold-heatmap, select Public, leave the README option off and click Create repository.
4. On the new page click “uploading an existing file”. If the repository already contains files, use Add file → Upload files.
5. Drag index.html, style.css, script.js, README.md and the entire data folder into the upload box together. Do not upload the ZIP or its outer folder. Check that data/xauusd.csv and data/markets.csv appear under data. Never upload passwords, account details or API keys.
6. Click Commit changes. This saves your files. Check that index.html is visible on the main repository page.
7. Open Settings → Pages. Under Build and deployment choose Deploy from a branch. Choose main and / (root). Click Save.
8. Wait a few minutes. Refresh Settings → Pages and click Visit site. The address should look like https://YOUR-USERNAME.github.io/gold-heatmap/ with your own username.
9. Click Statistics. Check for the Sample data badge and three charts. Try changing 1H to 4H. The hours chart should now show six rows.

GitHub guide https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## What each file does

- index.html holds the text, buttons and chart spaces and loads Plotly.
- style.css controls the colors, sizes and mobile layout.
- script.js reads the files, groups prices, calculates values and draws the charts in your browser.
- data/xauusd.csv contains the hourly gold prices. CSV means a text table with commas between fields.
- data/markets.csv contains matching hourly closes for the US Dollar Index, US 10-year Treasury yield in percentage points and silver in USD.
- README.md is this guide. Keep the names and capitalization unchanged.

## Use the heatmaps

The date boxes include both selected dates in UTC. The dates by the badge show the full file coverage. The small line shows up to the last 100 selected hourly closes. Hourly CSV saves the complete gold file.

Chart defaults shows volatility by weekday and time, plus average candle return by month and year. Selecting a metric applies it to both. Correlation always uses changes. All three use the selected dates and timeframe. Reset restores the original filters. The sun button changes theme.

- 1H groups hours 00–23 UTC. 4H starts at 00, 04, 08, 12, 16 and 20 UTC. Daily gives one row by weekday. Indian time is UTC plus 5 hours 30 minutes.
- Each bar uses the first open, highest high, lowest low and last close available in its UTC window. Weekends are excluded. Missing hours can make partial bars. No prices are invented to fill gaps.
- Volatility averages high minus low in dollars per ounce. A green $6 cell means a relatively large average range of $6. It does not predict direction.
- Average return is the mean of 100 × (close / open − 1) for individual bars. A monthly cell averages these percentages within that month, so it is different from the compounded monthly gain.
- Win rate is 100 × up bars / all bars. A flat bar counts in the total only. No fees, spreads or trading rules are included.
- Correlation matches closing timestamps and compares consecutive matched closes using Pearson correlation. Prices use percentage changes and yield uses differences. Gaps can span multiple bars. A minimum of three paired changes and variation in both series are required.
- Each legend shows its low and high. Range uses observed extremes, return centers on zero, win rate centers on 50%, and correlation runs from −1 to +1. Hover or tap for counts. A dash indicates missing or insufficient data.

## Replace the examples with real hourly data

1. Use a source that permits public redistribution. Public repositories retain history. Export a 1-hour XAUUSD chart from TradingView or your broker's MT4/MT5 history if your account supports it. Check whether timestamps are broker time or UTC. Gold futures such as GC=F are a different instrument. Daily data cannot give hourly patterns.
2. In a spreadsheet keep only the start time, open, high, low and close. Convert times to UTC before adding Z. For example, 14:30 India time becomes 09:00 UTC. Use one row per hour, no duplicates, decimal points and no thousands separators. Save as comma-separated UTF-8 text. Check in a text editor that the first two lines resemble this example.

    datetime,open,high,low,close
    2025-01-02T09:00:00Z,2650.00,2656.20,2648.10,2654.40

3. Name the file xauusd.csv. In GitHub open data → Add file → Upload files. Drop the file there and commit. In script.js click the pencil icon, change const sampleGold = true; to const sampleGold = false; and commit. Check the Imported data badge after Pages refreshes.
4. For correlation, replace markets.csv in the same folder with actual hourly market values at matching candle start times. Use the following order. A yield of 4.25 means 4.25 percent. Only include rows with all three observations.

    datetime,dxy,us10y,silver
    2025-01-02T09:00:00Z,108.2,4.25,29.70

5. Change const sampleMarkets = true; to const sampleMarkets = false; in script.js and commit. When only gold has been replaced, correlation is disabled to avoid mixing real and fake series. Both labels rely on you setting the flags accurately.

## Troubleshooting

- Blank charts after double-clicking index.html usually mean the browser blocked local CSV access. Open the published address or use GoldScope-Preview.html. If Python is already installed, you can also run python -m http.server 8000 in the extracted folder and open http://localhost:8000/.
- A 404 usually means the wrong folder was selected or index.html is nested. Check Settings → Pages and the Actions tab.
- If a chart is missing, reset dates, confirm the CSV headers, and check that your network allows cdn.plot.ly. On small screens scroll sideways for long year ranges.

## Optional daily refresh

Skip this entire section to keep the sample site. Gold-Updater.zip is separate. It requires a trusted HTTPS direct download URL for a complete hourly XAUUSD CSV in the exact format above. A chart webpage, manual export or JSON API will not work. No provider or API subscription is included.

1. Back up your data first. The first successful run replaces sample gold and switches its label. Later runs reject feeds that would remove imported history. The feed must have at least 24 completed hours, a candle within seven days and be under 20 MB.
2. In the repository open Settings → Secrets and variables → Actions → New repository secret. Name it GOLD_CSV_URL and paste your direct feed URL as its value. Never put it in the website code.
3. Extract Gold-Updater.zip. Upload update_data.py to the top level. It downloads and validates prices using Python on GitHub. No Python is needed on your computer.
4. In Settings → Pages change Source to GitHub Actions. Use Add file → Create new file. Enter .github/workflows/update-data.yml as the full name and paste the contents of that file from the updater ZIP. Enable hidden folders if needed. Commit to main. This workflow needs permission to push to main and deploy Pages.
5. Open Actions → Refresh gold and publish. Check the run or click Run workflow. It runs on pushes to main and daily around 03:17 UTC. Successful runs save gold to the repository and deploy the website. Market comparisons require separately maintained matching data. If the feed fails, check Actions for the error. To go back, disable the workflow and restore Deploy from a branch in Pages.
