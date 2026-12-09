#!/bin/bash
# Downloads the current zoeytian.com pages and every image into _download/
# Run once from Terminal:  bash ~/Documents/zoeytian-site/get-old-site.sh
cd "$(dirname "$0")" || exit 1
mkdir -p _download/pages _download/images _download/css
BASE="https://zoeytian.com"
SLUGS="state-48-extracts liberty-ink-publishing soma fat-buddha the-power-of-one-more guillermo-haro jamie-kern-lima john-mejia matt-onofrio prestige-social ible the-flower-shop tfs-packaging perfect-earth-modern-apothecary true-north-organics sky-wellness sky-dispensary asu-marketing ting-ting tao-te-ching awesomedu-website uber-modern-teahouse alibaba-yunos thesis-book-design dakele kabuki-redesign 3d-typographic-poster nahele-hale enspire-app the-pattern-of-lines-2 us-dollar-redesign manifesto color-experiment netease rush-hour-game-app sushi-app"
echo "Downloading pages..."
curl -sL -A "Mozilla/5.0" "$BASE/" -o _download/pages/home.html
for s in projects services contact $SLUGS; do
  curl -sL -A "Mozilla/5.0" "$BASE/$s/" -o "_download/pages/$s.html" && printf "."
done
echo
echo "Downloading page styles (for background images)..."
grep -ohE 'https?://(www\.)?zoeytian\.com/wp-content/uploads/elementor/css/[^"'"'"' ?]+\.css' _download/pages/*.html | sort -u | while read -r u; do
  curl -sL "$u" -o "_download/css/$(basename "$u")"
done
echo "Downloading fonts, animations and site styles..."
mkdir -p _download/assets
cat _download/pages/*.html _download/css/*.css 2>/dev/null | sed 's#\\/#/#g' \
  | grep -oE 'https?://(www\.)?zoeytian\.com/wp-content/[^"'"'"' )>,?]+\.(json|woff2?|ttf|otf|css)' \
  | grep -vE '/plugins/(elementor|elementor-pro)/assets/lib/font-awesome' | sort -u > _download/asset-urls.txt
while read -r u; do
  rel="${u#*wp-content/}"; mkdir -p "_download/assets/$(dirname "$rel")"
  [ -s "_download/assets/$rel" ] || curl -sL "$u" -o "_download/assets/$rel"
done < _download/asset-urls.txt
# fonts referenced from inside the downloaded stylesheets
grep -rhoE 'url\([^)]+\.(woff2?|ttf|otf)[^)]*\)' _download/assets _download/css 2>/dev/null | sed -E "s/url\(['\"]?//; s/['\"]?\)$//" | grep -E '^https?://' | sort -u | while read -r u; do
  rel="fonts/$(basename "${u%%\?*}")"; mkdir -p _download/assets/fonts; [ -s "_download/assets/$rel" ] || curl -sL "$u" -o "_download/assets/$rel"
done
echo "Finding images..."
cat _download/pages/*.html _download/css/*.css 2>/dev/null | sed 's#\\/#/#g' \
  | grep -oE 'https?://(www\.)?zoeytian\.com/wp-content/uploads/[^"'"'"' )>,]+\.(jpe?g|JPE?G|png|PNG|webp|avif|gif|svg|mp4|webm)' \
  | sed -E 's#^https?://(www\.)?zoeytian\.com#https://zoeytian.com#' | sort -u > _download/all-image-urls.txt
# full-size originals (strip -300x200 style size suffixes)
sed -E 's/-[0-9]+x[0-9]+(\.[A-Za-z0-9]+)$/\1/' _download/all-image-urls.txt | sort -u > _download/image-urls.txt
total=$(wc -l < _download/image-urls.txt | tr -d ' ')
echo "Downloading $total images (this can take several minutes)..."
n=0
while read -r u; do
  n=$((n+1)); rel="${u#*wp-content/uploads/}"; out="_download/images/$rel"
  mkdir -p "$(dirname "$out")"
  if [ ! -s "$out" ]; then
    code=$(curl -sL -w '%{http_code}' "$u" -o "$out")
    if [ "$code" != "200" ]; then
      rm -f "$out"
      stem="${u%.*}"; alt=$(grep -F "$stem-" _download/all-image-urls.txt | head -1)
      [ -n "$alt" ] && curl -sL "$alt" -o "$out"
    fi
  fi
  printf "\r  %s / %s" "$n" "$total"
done < _download/image-urls.txt
echo; echo "Done! Go back to Claude and say it's finished."
