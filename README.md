# Krithick Vasan — Portfolio

Cinematic portfolio website for **Krithick Vasan** — cinematographer, video
editor, and graphic designer. Static site (HTML/CSS/JS, no build step),
deployed on Netlify.

## Architecture

```
Browser ──► Netlify (index.html / style.css / script.js, poster images)
   │
   ├──────► S3 bucket "portfolio-vid" (us-east-1)
   │        Public ListBucket XML is fetched per category folder to
   │        discover videos automatically — no code change needed
   │        when videos are added or removed.
   │
   └──────► CloudFront (dxg7rsklfwdxn.cloudfront.net)
            Actual video/poster bytes are streamed from the CDN,
            with HTTP range requests for seeking/buffering.
```

Video categories are the S3 folder prefixes in `script.js`
(`PORTFOLIO_CATEGORIES`):

- `Instagram reels/`
- `Commercial and Paid Promotions/`
- `Cinematic Videos/`

## Adding a video

1. Upload the video to the matching folder in the `portfolio-vid` bucket,
   e.g. `Instagram reels/3.mp4`. Numeric names are shown in order
   ("Reel 03"); a descriptive filename becomes the card title.
2. **Thumbnails are automatic** — no poster upload needed. When a card
   nears the viewport, the browser range-requests only the video
   metadata + first frame (faststart MP4) and shows that frame.
   Optional override: upload a poster image with the same name, e.g.
   `Instagram reels/3.jpg` (JPG/WebP, ~1280px, <150 KB; `.jpg`,
   `.jpeg`, `.webp`, `.png` supported), and it is used instead.
3. That's it — the site lists the bucket on load and picks it up.
   If a replaced file keeps the same name, invalidate that path in
   CloudFront so visitors don't get the cached old version.

## Performance principles in the code

- **Automatic thumbnails, minimal bytes.** Cards near the viewport
  (IntersectionObserver, 300px ahead, max 2 at a time, skipped on
  Save-Data/2G) fetch only metadata + first frame via range request
  (`preload="metadata"`, `#t=0.5`) — the moov box is tens of KB plus
  the first GOP, not the whole file. If CloudFront sends CORS headers
  the frame is captured to an image and the stream released; otherwise
  the paused frame stays as the thumbnail. Hover (desktop only) starts
  a muted preview; leaving the card stops streaming after 1.5s.
  Click opens the modal player.
- Only one preview streams at a time.
- S3 listing fetches are cacheable, with a 10s timeout and one retry.
- Hero image is preloaded with `fetchpriority="high"`; fonts are
  trimmed to used weights with `display=swap`; GSAP is deferred and
  the hero still appears if the CDN fails or reduced motion is set.
- `style.css?v=3` / `script.js?v=3` cache-busting — bump the version
  when deploying changes to those files.

## AWS settings still to configure (manual, in the AWS console)

These need account access and are **not** done by this repo:

1. **CloudFront cache headers.** Set long-lived caching on the
   distribution / S3 objects, e.g. `Cache-Control: public,
   max-age=31536000, immutable` for videos and posters (invalidate on
   replace), and a short TTL (or `max-age=60`) for the S3 listing
   response so new uploads appear quickly but repeat visits are fast.
2. **(Optional) CloudFront CORS for thumbnail capture.** Add a response
   headers policy with `Access-Control-Allow-Origin: *` (or the site
   origin) so the browser can capture the first frame to an image and
   fully release each preview stream. Without it, automatic
   thumbnails still work — the paused metadata frame is shown.
   Poster JPGs are no longer required.
3. **Compress / adaptive streaming.** Some originals are very large
   (a cinematic video is ~497 MB, a reel ~44 MB). Re-encode web
   versions (e.g. 1080p, H.264, faststart, ~8–16 Mbps) or move to
   HLS adaptive streaming (MediaConvert + CloudFront) so playback
   starts fast on mobile data. Keep originals offline.
4. **Replace public ListBucket with a manifest.** Public listing works
   but exposes the bucket contents and costs a request per category.
   A `manifest.json` in the bucket (updated on upload) would be
   faster and let the bucket go private behind CloudFront OAC.
5. **Hero image.** `assets/Profile/Profile_1.png` is actually a
   1148×2560 JPEG (391 KB) with a `.png` name. Resize/compress to
   WebP (~1600px tall, <150 KB) and rename consistently.

## Repo hygiene note

`assets/videos/*.mp4` are Git LFS pointers tracked in this repo even
though the site streams from S3. They should be removed from tracking
(`git rm --cached` + LFS cleanup) in a separate change — `.gitignore`
now prevents new videos being committed. `Profile_2.png` is unused.

## Local development

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

Note: the S3 listing requires the bucket's CORS to allow your origin;
on localhost the Works section may show "Videos could not be loaded"
if localhost is not in the CORS rules.
