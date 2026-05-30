import type { Issue } from './types';
import type { SanitizedPage } from '../scraper/types';
import { countKeywordOccurrences } from './keywords';

const THIN_CONTENT_THRESHOLD = 300;
const TITLE_MIN = 40;
const TITLE_MAX = 60;
const META_MIN = 100;
const META_MAX = 160;
const URL_MAX_LENGTH = 100;

// Generic titles that provide no SEO signal
const GENERIC_TITLE_RE = /^(home|homepage|page|untitled|about|contact|welcome|default|index|new page|sample page)$/i;

// Action words that signal a good meta description CTA
const CTA_WORDS_RE = /\b(discover|learn|find|get|buy|book|explore|shop|see|read|try|start|join|download|sign up|register|compare)\b/i;

export function detectIssues(page: SanitizedPage, inferredKeyword: string): Issue[] {
  const issues: Issue[] = [];
  let id = 1;
  const kwDisplay = inferredKeyword || 'your target keyword';

  const push = (
    severity: Issue['severity'],
    field: string,
    message: string,
    suggestion?: string,
  ) => issues.push({ id: `issue-${id++}`, severity, field, message, suggestion });

  // ── 1. CRITICAL: Robots noindex ─────────────────────────────────────────────
  if (page.robotsNoindex) {
    push(
      'Critical', 'technical',
      'Page has noindex set — Google cannot include it in search results.',
      page.isWordPress
        ? buildWpFix(page, 'noindex',
            'Go to Settings → Reading → uncheck "Discourage search engines from indexing this site".',
            'Edit Post → Yoast SEO → Advanced → set "Allow search engines to show this Post" to Yes.',
            'Edit Post → Rank Math → Advanced → set "Robots Meta" to Index.',
            'Edit Post → All in One SEO → Advanced → uncheck "No Index".',
          )
        : 'Remove or change <meta name="robots" content="noindex">. This is the highest-priority fix — no other SEO changes matter while noindex is active.',
    );
  }

  // ── 2. TITLE ────────────────────────────────────────────────────────────────
  if (!page.title) {
    push(
      'Critical', 'title',
      'Page is missing a title tag.',
      page.isWordPress
        ? buildWpFix(page, 'title',
            'Install Yoast SEO or Rank Math — they handle title tags automatically. Without a plugin, edit your theme\'s header.php.',
            'Edit Post → Yoast SEO → Edit Snippet → SEO Title. Include the keyword near the start. Keep it 50–60 characters.',
            'Edit Post → Rank Math → Edit Snippet → Title. Place the keyword first.',
            'Edit Post → All in One SEO → AIOSEO Settings → Title.',
          )
        : `Add a <title> tag between ${TITLE_MIN}–${TITLE_MAX} characters with "${kwDisplay}" near the beginning.`,
    );
  } else {
    // Generic title check
    if (GENERIC_TITLE_RE.test(page.title.trim())) {
      push(
        'Warning', 'title',
        `Title "${page.title}" is too generic. Google may rewrite it and it provides no topical signal.`,
        `Replace with a descriptive title that includes "${kwDisplay}" and explains what the page offers. Example: "${kwDisplay} – [Brand Name] | [Key Benefit]".`,
      );
    } else if (page.title.length < TITLE_MIN) {
      push(
        'Warning', 'title',
        `Title is too short (${page.title.length} chars). Aim for ${TITLE_MIN}–${TITLE_MAX} characters.`,
        page.isWordPress
          ? buildWpFix(page, 'title',
              `Edit Post → SEO plugin → Edit Snippet → expand the title to ${TITLE_MIN}–${TITLE_MAX} chars.`,
              `Edit Post → Yoast SEO → Edit Snippet → SEO Title. Expand "${page.title}" by adding a location, benefit, or brand name.`,
              `Edit Post → Rank Math → Edit Snippet → Title. Expand to ${TITLE_MIN}–${TITLE_MAX} characters.`,
              `Edit Post → All in One SEO → Title. Add more context.`,
            )
          : `Expand "${page.title}" by adding a location, key feature, or USP. Target: ${TITLE_MIN}–${TITLE_MAX} chars.`,
      );
    } else if (page.title.length > TITLE_MAX) {
      push(
        'Warning', 'title',
        `Title is too long (${page.title.length} chars). Google truncates at ~60 characters.`,
        page.isWordPress
          ? buildWpFix(page, 'title',
              `Edit Post → SEO plugin → Edit Snippet → trim the title to under ${TITLE_MAX} chars.`,
              `Edit Post → Yoast SEO → Edit Snippet → SEO Title. Trim to under ${TITLE_MAX} chars.`,
              `Edit Post → Rank Math → Edit Snippet → Title. Shorten to under ${TITLE_MAX} chars.`,
              `Edit Post → All in One SEO → Title. Remove extra words.`,
            )
          : `Trim "${page.title}" to under ${TITLE_MAX} chars. Move secondary info to the meta description.`,
      );
    }

    // Keyword near beginning of title
    if (inferredKeyword && page.title) {
      const kwLower = inferredKeyword.toLowerCase();
      if (!page.title.toLowerCase().includes(kwLower)) {
        push(
          'Info', 'title',
          `Keyword "${inferredKeyword}" not found in title tag.`,
          `Rewrite the title to start with or prominently feature "${inferredKeyword}". Front-loading the keyword increases its weight in Google's relevance scoring.`,
        );
      } else if (!page.title.toLowerCase().slice(0, 30).includes(kwLower)) {
        push(
          'Info', 'title',
          `Keyword "${inferredKeyword}" appears late in the title. Moving it closer to the beginning improves ranking weight.`,
          `Reorder the title so "${inferredKeyword}" appears in the first 30 characters. Google weights terms at the front of the title more heavily.`,
        );
      }
    }
  }

  // ── 3. META DESCRIPTION ──────────────────────────────────────────────────────
  if (!page.metaDescription) {
    push(
      'Critical', 'metaDescription',
      'Page is missing a meta description.',
      page.isWordPress
        ? buildWpFix(page, 'metaDescription',
            'Install Yoast SEO or Rank Math → Edit Post → Edit Snippet → fill in the Meta Description field.',
            `Edit Post → Yoast SEO → Edit Snippet → Meta Description. Write 140–160 chars including "${kwDisplay}" and a call to action.`,
            'Edit Post → Rank Math → Edit Snippet → Description. Write 140–160 chars.',
            'Edit Post → All in One SEO → AIOSEO Settings → Meta Description.',
          )
        : `Write a 120–160 character summary that includes "${kwDisplay}", a key benefit, and a call to action.`,
    );
  } else {
    if (page.metaDescription.length < META_MIN) {
      push(
        'Warning', 'metaDescription',
        `Meta description is too short (${page.metaDescription.length} chars). Aim for ${META_MIN}–${META_MAX} characters.`,
        page.isWordPress
          ? buildWpFix(page, 'metaDescription',
              `Edit Post → SEO plugin → Edit Snippet → expand the description to ${META_MIN}–${META_MAX} chars.`,
              `Edit Post → Yoast SEO → Edit Snippet → Meta Description. Expand to ${META_MIN}–${META_MAX} chars with a specific benefit and CTA.`,
              `Edit Post → Rank Math → Edit Snippet → Description. Expand to ${META_MIN}–${META_MAX} chars.`,
              `Edit Post → All in One SEO → Meta Description. Add more detail.`,
            )
          : `Expand the description to ${META_MIN}–${META_MAX} chars. Add a specific benefit, differentiator, or CTA.`,
      );
    } else if (page.metaDescription.length > META_MAX) {
      push(
        'Warning', 'metaDescription',
        `Meta description is too long (${page.metaDescription.length} chars). Google truncates at ~160 characters.`,
        page.isWordPress
          ? buildWpFix(page, 'metaDescription',
              `Edit Post → SEO plugin → Edit Snippet → trim the description to under ${META_MAX} chars.`,
              `Edit Post → Yoast SEO → Edit Snippet → Meta Description. Trim to under ${META_MAX} chars.`,
              `Edit Post → Rank Math → Edit Snippet → Description. Shorten to under ${META_MAX} chars.`,
              `Edit Post → All in One SEO → Meta Description. Remove excess text.`,
            )
          : `Shorten to under ${META_MAX} chars so the full text shows in search results.`,
      );
    }

    // Meta description CTA check
    if (!CTA_WORDS_RE.test(page.metaDescription)) {
      push(
        'Info', 'metaDescription',
        'Meta description has no clear call to action. Action words increase click-through rate.',
        `Start the description with an action verb such as "Discover", "Learn", "Find", "Get", or "Explore". Example: "Discover the best ${kwDisplay} — [key benefit]. [CTA]". Higher CTR feeds Google's behavioral ranking signals.`,
      );
    }
  }

  // ── 4. H1 ────────────────────────────────────────────────────────────────────
  if (page.isLikelyJsRendered && !page.h1 && page.wordCount === 0) {
    push(
      'Info', 'rendering',
      'Page appears to be JavaScript-rendered. H1 and body content are not visible in the initial HTML response.',
      `Enable SSR or SSG so Google sees your "${kwDisplay}" content without executing JavaScript. In Next.js use Server Components or getStaticProps.`,
    );
  } else {
    if (!page.h1) {
      push(
        'Critical', 'h1',
        'Page is missing an H1 heading.',
        page.isWordPress
          ? buildWpFix(page, 'h1',
              'The WordPress post/page title at the top of the editor becomes the H1. Make sure it is filled in and includes your keyword.',
              `Edit Post → the post title at the top becomes the H1. Include "${kwDisplay}" in it. Yoast shows a live preview.`,
              `Edit Post → the post title becomes the H1. Include "${kwDisplay}".`,
              `Edit Post → the page/post title becomes the H1. Include "${kwDisplay}".`,
            )
          : `Add a single H1 that clearly states the page topic and includes "${kwDisplay}".`,
      );
    } else {
      // Multiple H1 detection
      if (page.h1Count > 1) {
        push(
          'Warning', 'h1',
          `${page.h1Count} H1 headings found on this page. A page should have exactly one H1.`,
          page.isWordPress
            ? 'In WordPress, the post title automatically becomes the H1. If your theme also adds a hero H1, you have duplicates. Check your theme\'s header or hero section — change extra H1s to H2 or H3. In the Gutenberg editor: click each "Heading" block and check its level in the block settings sidebar.'
            : `Find and change all extra H1 elements to H2 or H3. Only the main page topic should be an H1. Having ${page.h1Count} H1s confuses Google about which heading represents the page topic.`,
        );
      }

      // [NEW #1] Keyword in H1
      if (inferredKeyword && !page.h1.toLowerCase().includes(inferredKeyword.toLowerCase())) {
        push(
          'Warning', 'h1',
          `Keyword "${inferredKeyword}" not found in H1. H1 is the strongest topical signal on the page.`,
          page.isWordPress
            ? buildWpFix(page, 'h1',
                `Edit the post/page title to include "${inferredKeyword}". In WordPress the title IS the H1.`,
                `Edit Post → update the post title (top of editor) to include "${inferredKeyword}". The title becomes the H1.`,
                `Edit Post → update the post title to include "${inferredKeyword}".`,
                `Edit Post → update the page/post title to include "${inferredKeyword}".`,
              )
            : `Rewrite your H1 to include "${inferredKeyword}". Google uses the H1 as the primary topical signal — it should directly describe what the page is about using the target keyword in its natural form.`,
        );
      }
    }

    // Word count
    if (page.wordCount < THIN_CONTENT_THRESHOLD) {
      const isZeroWords = page.wordCount === 0;
      push(
        'Critical', 'content',
        isZeroWords
          ? 'No body text detected. Content may be JavaScript-rendered or the page has no visible text.'
          : `Thin content: only ${page.wordCount} words. Aim for at least ${THIN_CONTENT_THRESHOLD} words.`,
        isZeroWords
          ? `If content loads via JavaScript, implement SSR/SSG. Otherwise add at least 300 words covering: what you offer, key features, FAQs, and a clear CTA — all incorporating "${kwDisplay}".`
          : `Add at least ${THIN_CONTENT_THRESHOLD - page.wordCount} more words. Cover: what you offer, who it's for, key benefits, FAQs, and location/context. Include "${kwDisplay}" naturally 2–4 times.`,
      );
    }

    // H2 presence
    if (page.h2s.length === 0) {
      push(
        'Warning', 'headings',
        'No H2 headings found. Subheadings help Google understand your content structure.',
        page.isWordPress
          ? 'In the Gutenberg editor: add a Heading block (set to H2) for each main section. In Classic Editor: use the paragraph style dropdown to select "Heading 2". Aim for 3–5 H2s covering your key topics.'
          : `Add 3–5 H2 subheadings that organise your content. For "${kwDisplay}", consider: "About", "Features", "How It Works", "Pricing", "FAQ". Include "${kwDisplay}" in at least one H2.`,
      );
    } else if (page.h2s.length < 3) {
      push(
        'Info', 'headings',
        `Only ${page.h2s.length} H2 heading${page.h2s.length === 1 ? '' : 's'} found. More subheadings improve scannability and topical coverage.`,
        `Aim for 3–5 H2s that break the content into logical sections. Each H2 is an opportunity to target a related long-tail variation of "${kwDisplay}".`,
      );
    }

    // [NEW #10] Keyword in at least one H2
    if (inferredKeyword && page.h2s.length > 0) {
      const keywordInAnyH2 = page.h2s.some((h2) =>
        h2.toLowerCase().includes(inferredKeyword.toLowerCase()),
      );
      if (!keywordInAnyH2) {
        push(
          'Info', 'headings',
          `Keyword "${inferredKeyword}" not found in any H2 heading. Including it in subheadings reinforces topical relevance.`,
          `Edit at least one H2 to naturally include "${inferredKeyword}" or a close variation. Example H2: "Why Choose ${inferredKeyword}", "How ${inferredKeyword} Works", or "Best ${inferredKeyword} Options". This signals to Google that the entire page — not just the title — is about this topic.`,
        );
      }
    }
  }

  // ── 5. KEYWORD DENSITY ───────────────────────────────────────────────────────
  if (inferredKeyword && page.wordCount > 0) {
    const kwCount = countKeywordOccurrences(page.bodyText, inferredKeyword.toLowerCase());
    const density = (kwCount / page.wordCount) * 100;

    if (density < 0.5) {
      push(
        'Info', 'content',
        `Keyword "${inferredKeyword}" density is too low (${density.toFixed(1)}%). Aim for 0.5–3%.`,
        `"${inferredKeyword}" appears only ${kwCount} time${kwCount === 1 ? '' : 's'} in ${page.wordCount} words. Add it naturally in your opening paragraph, at least one H2, and the conclusion.`,
      );
    } else if (density > 3) {
      push(
        'Info', 'content',
        `Keyword "${inferredKeyword}" density may be too high (${density.toFixed(1)}%). Aim for 0.5–3%.`,
        `"${inferredKeyword}" appears ${kwCount} times — replace some with related phrases or synonyms. Over-optimisation can trigger Google's spam filters.`,
      );
    }
  } else if (inferredKeyword && page.wordCount === 0) {
    push(
      'Info', 'content',
      `Keyword "${inferredKeyword}" density cannot be measured (no visible body text).`,
      `Once body content is visible to crawlers, aim for "${inferredKeyword}" at 0.5–3% density — roughly 2–5 times per 300 words.`,
    );
  }

  // [NEW #2] Keyword in first 150 words
  if (inferredKeyword && page.wordCount >= 150) {
    const first150 = page.bodyText.split(/\s+/).slice(0, 150).join(' ').toLowerCase();
    if (!first150.includes(inferredKeyword.toLowerCase())) {
      push(
        'Warning', 'content',
        `Keyword "${inferredKeyword}" not found in the first 150 words. Google weights content that appears early on the page.`,
        `Add "${inferredKeyword}" naturally within the first paragraph or opening section. Readers and search engines both judge a page by how it opens — stating the topic immediately reinforces relevance.`,
      );
    }
  }

  // ── 6. TECHNICAL: Title ≈ H1 ────────────────────────────────────────────────
  if (page.title && page.h1 && page.title.toLowerCase() === page.h1.toLowerCase()) {
    push(
      'Info', 'technical',
      'Title tag and H1 are identical. Google recommends differentiating them.',
      `The title should be click-optimised for SERP (include brand, CTA, or USP). The H1 should describe the page in plain language. Keep "${kwDisplay}" in both, but vary the phrasing — e.g. title: "${kwDisplay} | Brand", H1: "The Best ${kwDisplay} for [audience]".`,
    );
  }

  // ── 7. IMAGES ────────────────────────────────────────────────────────────────
  const { total, missingAlt, emptyAlt, withoutDimensions, withGenericFilenames } = page.images;
  if (total > 0) {
    if (missingAlt === total) {
      push(
        'Critical', 'images',
        `All ${total} image${total > 1 ? 's are' : ' is'} missing alt attributes.`,
        page.isWordPress
          ? 'WordPress fix: in the Gutenberg editor click each image block → Block settings (right panel) → Alt Text. Or Media Library → click each image → Alt Text field. Alt text is how Google understands your images.'
          : `Add descriptive alt text to every image. For "${kwDisplay}" content, describe what's in each image and include the keyword where relevant.`,
      );
    } else if (missingAlt > total * 0.5) {
      push(
        'Critical', 'images',
        `${missingAlt} of ${total} images are missing alt attributes (${Math.round(missingAlt / total * 100)}% without alt).`,
        page.isWordPress
          ? `WordPress fix: Media Library → select each image without alt text → fill in the Alt Text field. Or in Gutenberg click the image block → Alt Text. Fix all ${missingAlt} images.`
          : `Add alt text to all ${missingAlt} images missing it. Descriptive alt text helps Google rank images and improves accessibility.`,
      );
    } else if (missingAlt > 0) {
      push(
        'Warning', 'images',
        `${missingAlt} image${missingAlt > 1 ? 's are' : ' is'} missing alt attributes.`,
        page.isWordPress
          ? `WordPress fix: in Gutenberg click the image block without alt → Block settings → Alt Text. Describe the image and include "${kwDisplay}" where naturally appropriate.`
          : `Add descriptive alt text to the ${missingAlt} image${missingAlt > 1 ? 's' : ''} without it. Include "${kwDisplay}" where naturally appropriate.`,
      );
    }

    if (emptyAlt > 0 && missingAlt === 0) {
      push(
        'Info', 'images',
        `${emptyAlt} image${emptyAlt > 1 ? 's have' : ' has'} empty alt="" attributes.`,
        `Empty alt="" is correct for purely decorative images. If any contain meaningful content (photos, infographics, product shots), add descriptive alt text.`,
      );
    }

    // CLS: missing dimensions
    if (withoutDimensions > 0) {
      push(
        'Warning', 'images',
        `${withoutDimensions} image${withoutDimensions > 1 ? 's are' : ' is'} missing width/height attributes, causing layout shifts (CLS — a Core Web Vitals ranking signal).`,
        page.isWordPress
          ? 'WordPress adds width/height automatically for images inserted via the block editor from the Media Library. Check that you\'re not using raw HTML <img> tags. For theme images, add explicit width and height attributes to the img elements in your theme files.'
          : `Add explicit width and height to every <img> tag. Example: <img src="photo.jpg" width="800" height="600" alt="...">. Without dimensions, the browser can't reserve space before the image loads — content shifts as it appears, hurting your CLS score.`,
      );
    }

    // [NEW #8] Generic image filenames
    if (withGenericFilenames > 0) {
      push(
        'Info', 'images',
        `${withGenericFilenames} image${withGenericFilenames > 1 ? 's have' : ' has'} generic filenames (e.g. img001.jpg, DSC_4892.jpg). Google uses filenames as image ranking signals.`,
        page.isWordPress
          ? `Before uploading images, rename them to describe their content — e.g. "${kwDisplay.toLowerCase().replace(/\s+/g, '-')}-photo.jpg" instead of "IMG_001.jpg". WordPress cannot rename files after upload without a plugin. Use "Media File Renamer" plugin to rename existing files.`
          : `Rename image files to be descriptive before uploading. Use hyphens, not underscores: "${kwDisplay.toLowerCase().replace(/\s+/g, '-')}-description.jpg". Google's image search ranking uses both filename and alt text as relevance signals.`,
      );
    }
  }

  // [NEW #6] LCP image optimization
  if (total > 0) {
    if (page.lcpImageHasLazy) {
      push(
        'Critical', 'technical',
        'First image has loading="lazy" — this delays the Largest Contentful Paint (LCP), a Core Web Vitals ranking signal.',
        page.isWordPress
          ? 'In WordPress, the hero/first image should NOT be lazy loaded. In Gutenberg, click the first image block → Block settings → uncheck "Lazy-load". Or if your theme or a plugin adds lazy loading to all images, configure it to skip the first image (most good lazy-load plugins have a "number of images to skip" setting, typically set to 1 or 2).'
          : 'Remove loading="lazy" from your first/hero image. Lazy loading is good for images below the fold, but applying it to the first visible image delays when Google can measure LCP. Optionally add fetchpriority="high" to tell the browser to load it first.',
      );
    } else if (!page.lcpImageHasFetchPriority && !page.hasPreloadImage) {
      push(
        'Info', 'technical',
        'First image has no fetchpriority="high" or <link rel="preload"> hint. Adding one can improve LCP.',
        page.isWordPress
          ? 'Add fetchpriority="high" to your hero/banner image. In Gutenberg you cannot do this via the UI — you\'ll need to add it via a filter in your theme\'s functions.php, or use a performance plugin like "Perfmatters" or "WP Rocket" which can automatically add fetchpriority to the hero image.'
          : 'Add fetchpriority="high" to your hero/first image: <img src="hero.jpg" fetchpriority="high" alt="...">. Or add <link rel="preload" as="image" href="hero.jpg" fetchpriority="high"> in <head>. This tells the browser to fetch it as the highest priority resource, reducing LCP time.',
      );
    }
  }

  // ── 8. CANONICAL ─────────────────────────────────────────────────────────────
  if (!page.canonical) {
    push(
      'Warning', 'technical',
      'No canonical tag found. Without it, Google may index duplicate URL variants and split PageRank.',
      page.isWordPress
        ? buildWpFix(page, 'canonical',
            'Install Yoast SEO or Rank Math — both add canonical tags automatically to every post and page.',
            'Yoast SEO adds canonical tags automatically. To set a custom canonical: Edit Post → Yoast SEO → Advanced → Canonical URL.',
            'Rank Math adds canonical tags automatically. Custom: Edit Post → Rank Math → Advanced → Canonical URL.',
            'All in One SEO adds canonical tags automatically. Custom: Edit Post → All in One SEO → Advanced → Canonical URL.',
          )
        : 'Add <link rel="canonical" href="https://yourdomain.com/this-page/"> to your <head>. This consolidates PageRank when Google sees the page via multiple URLs.',
    );
  } else if (!page.canonical.startsWith('https://')) {
    push(
      'Warning', 'technical',
      `Canonical URL uses HTTP, not HTTPS: "${page.canonical}".`,
      'Update the canonical tag to use https://. An HTTP canonical on an HTTPS page confuses Google about your preferred URL.',
    );
  }

  // ── 9. VIEWPORT ──────────────────────────────────────────────────────────────
  if (!page.hasViewport) {
    push(
      'Critical', 'technical',
      'Missing viewport meta tag. Google uses mobile-first indexing — without it the page is treated as not mobile-friendly.',
      page.isWordPress
        ? 'This is controlled by your theme. Switch to a responsive theme (Appearance → Themes) or check that your theme\'s header.php contains: <meta name="viewport" content="width=device-width, initial-scale=1">. All modern WordPress themes include this automatically.'
        : 'Add <meta name="viewport" content="width=device-width, initial-scale=1"> inside your <head>.',
    );
  }

  // ── 10. LANG ATTRIBUTE ───────────────────────────────────────────────────────
  if (!page.langAttr) {
    push(
      'Info', 'technical',
      'Missing lang attribute on <html> element. Google uses it to understand page language.',
      page.isWordPress
        ? 'WordPress sets the lang attribute automatically based on Settings → General → Site Language. Ensure a language is selected there.'
        : 'Add a lang attribute to your <html> tag. Example: <html lang="en"> for English, <html lang="pl"> for Polish.',
    );
  }

  // [NEW #5] Social: og:title
  if (!page.ogTitle) {
    push(
      'Warning', 'technical',
      'Missing og:title tag. Google uses it as a fallback source for title links in search results.',
      page.isWordPress
        ? buildWpFix(page, 'ogTitle',
            'Install Yoast SEO or Rank Math — both add og:title automatically.',
            'Yoast SEO adds og:title automatically. To customise: Edit Post → Yoast SEO → Social → Facebook Title.',
            'Rank Math adds og:title automatically from the post title. Custom: Edit Post → Rank Math → Social → Facebook.',
            'All in One SEO adds og:title automatically.',
          )
        : 'Add <meta property="og:title" content="Your Page Title"> to your <head>. Google uses this as a fallback when your <title> is missing or poor.',
    );
  }

  // [NEW #5] Social: og:description
  if (!page.ogDescription) {
    push(
      'Info', 'technical',
      'Missing og:description. Controls the description shown when the page is shared on social media.',
      page.isWordPress
        ? buildWpFix(page, 'ogDescription',
            'Install Yoast SEO or Rank Math — both add og:description automatically from the meta description.',
            'Yoast SEO uses the meta description as og:description automatically. Custom: Edit Post → Yoast → Social → Facebook Description.',
            'Rank Math uses the meta description as og:description. Custom: Edit Post → Rank Math → Social → Facebook Description.',
            'All in One SEO adds og:description from the meta description.',
          )
        : 'Add <meta property="og:description" content="Your description here"> to your <head>. Controls how your page appears when shared on Facebook, LinkedIn, and other platforms.',
    );
  }

  // [NEW #5] Social: og:url
  if (!page.ogUrl) {
    push(
      'Info', 'technical',
      'Missing og:url. Without it, social networks may use a different URL than your canonical.',
      page.isWordPress
        ? 'Yoast SEO and Rank Math add og:url automatically. If missing, check that your SEO plugin is active and updated.'
        : 'Add <meta property="og:url" content="https://yourdomain.com/canonical-url"> to your <head>. Should match your canonical URL exactly.',
    );
  }

  // [NEW #5] Social: og:image
  if (!page.ogImage) {
    push(
      'Warning', 'technical',
      'Missing og:image. Shared links on social media will show no image, reducing click-through rates.',
      page.isWordPress
        ? buildWpFix(page, 'ogImage',
            'Set a Featured Image for this post/page (top-right panel). Most SEO plugins use it as og:image automatically.',
            'Set a Featured Image (right panel in Gutenberg) — Yoast uses it as og:image. Custom: Edit Post → Yoast → Social → Facebook Image.',
            'Set a Featured Image — Rank Math uses it as og:image. Custom: Edit Post → Rank Math → Social → Custom Thumbnail.',
            'Set a Featured Image — All in One SEO uses it as og:image. Custom: Edit Post → All in One SEO → Social → Open Graph Image.',
          )
        : 'Add <meta property="og:image" content="https://yourdomain.com/image.jpg"> with a 1200×630px image. Controls how your link appears when shared on social media.',
    );
  }

  // ── 11. STRUCTURED DATA ───────────────────────────────────────────────────────
  if (page.structuredDataTypes.length === 0) {
    push(
      'Info', 'technical',
      'No structured data (Schema.org JSON-LD) found. Structured data enables rich results in Google (star ratings, breadcrumbs, article info) which increase CTR by 25–82%.',
      page.isWordPress
        ? buildWpFix(page, 'structuredData',
            'Install "Schema & Structured Data for WP & AMP" (free) or use Yoast/Rank Math which include Article and BreadcrumbList schema automatically.',
            'Yoast SEO Premium adds Article schema automatically. For breadcrumbs: Yoast → Search Appearance → Breadcrumbs → enable. Validate with Google\'s Rich Results Test.',
            'Rank Math adds Article, BreadcrumbList and other schema automatically. Configure under Settings → Titles & Meta → Schema.',
            'All in One SEO includes schema markup. Configure under All in One SEO → Search Appearance → Content Types → Schema.',
          )
        : 'Add JSON-LD structured data. Start with BreadcrumbList (shows in SERP URL path) and Article/Organization markup. Validate with Google\'s Rich Results Test at search.google.com/test/rich-results.',
    );
  }

  // [NEW #9] E-E-A-T signals
  if (!page.publishedTime && !page.authorName) {
    push(
      'Info', 'content',
      'No publication date or author information detected. Google\'s E-E-A-T (Experience, Expertise, Authoritativeness, Trustworthiness) guidelines treat these as trust signals.',
      page.isWordPress
        ? 'In WordPress, author info is automatically available when posts are assigned to a user. Make sure posts show the author name and publish date. Enable "Show author bio" in your theme settings. For structured data: Yoast and Rank Math add Article schema with author and date automatically when a post is published (not a page). Consider adding an author bio section at the bottom of posts.'
        : 'Add author and publication date signals: (1) <meta name="author" content="Author Name"> in <head>; (2) <time datetime="2024-01-15">January 15, 2024</time> visible on the page; (3) JSON-LD Article schema with "author" and "datePublished" properties. These signals help Google assess content trustworthiness, especially for YMYL (health, finance, legal) topics.',
    );
  } else if (!page.authorName) {
    push(
      'Info', 'content',
      'No author information found. Adding an author improves E-E-A-T (Experience, Expertise, Authoritativeness, Trustworthiness).',
      page.isWordPress
        ? 'Make sure the post is assigned to an author user. Add an author bio section to your theme. Yoast SEO and Rank Math automatically include author data in Article schema.'
        : 'Add author information: (1) <meta name="author" content="Author Name"> in <head>; (2) visible author byline on the page; (3) Article JSON-LD with "author": {"@type": "Person", "name": "...", "url": "author-profile-url"}.',
    );
  }

  // [NEW #4] URL quality analysis
  try {
    const parsedUrl = new URL(page.url);
    const urlPath = parsedUrl.pathname.toLowerCase();
    const urlParams = [...parsedUrl.searchParams.keys()];

    // URL too long
    if (page.url.length > URL_MAX_LENGTH) {
      push(
        'Info', 'url',
        `URL is ${page.url.length} characters long (recommended: under ${URL_MAX_LENGTH}). Long URLs are harder to share and may be truncated in SERPs.`,
        page.isWordPress
          ? 'Set a shorter URL slug: Edit Post → Permalink (shown below the title in the editor) → click "Edit" → type a shorter, keyword-rich slug. Use hyphens, not underscores. Example: /best-seo-tools instead of /blog/2024/01/15/the-best-seo-tools-for-digital-marketers-in-2024.'
          : `Shorten the URL to under ${URL_MAX_LENGTH} characters. Use a concise, keyword-focused slug with hyphens. Example: /best-seo-tools instead of /the-best-seo-tools-for-digital-marketers-2024.`,
      );
    }

    // Excessive query parameters
    if (urlParams.length > 2) {
      push(
        'Warning', 'url',
        `URL has ${urlParams.length} query parameters. URLs with many parameters are harder for Google to crawl efficiently and are rarely indexed.`,
        'Set a canonical URL pointing to the clean version (no or minimal query params). Consider enabling URL rewrites so important pages have clean URLs. In WordPress: Settings → Permalinks → select "Post name" structure.',
      );
    }

    // Keyword in URL path
    if (inferredKeyword && urlPath !== '/' && urlPath !== '') {
      const kwSlug = inferredKeyword.toLowerCase().replace(/\s+/g, '-');
      const kwWords = inferredKeyword.toLowerCase().split(/\s+/);
      const kwInPath = kwWords.every((w) => urlPath.includes(w)) || urlPath.includes(kwSlug);
      if (!kwInPath) {
        push(
          'Info', 'url',
          `Keyword "${inferredKeyword}" not found in the URL path. URLs with keywords rank marginally better and help users understand the page topic.`,
          page.isWordPress
            ? `Edit Post → Permalink (below the title) → change the slug to include "${kwSlug}". Example: /your-category/${kwSlug}/. Change this before the page is indexed — after indexing, set up a 301 redirect from the old URL.`
            : `Consider updating the URL slug to include "${kwSlug}". If the page is already indexed, set up a 301 redirect from the old URL to avoid losing PageRank.`,
        );
      }
    }
  } catch { /* invalid URL — skip URL checks */ }

  // [NEW #7] Links without anchor text
  if (page.linksWithoutAnchorText > 2) {
    push(
      'Warning', 'links',
      `${page.linksWithoutAnchorText} links have no anchor text. Empty links waste the relevance signal passed to the linked page and confuse screen readers.`,
      'Find all links with no text (common in icon-only buttons, image links without alt text, or JavaScript-generated links) and add descriptive anchor text. For icon links, use an aria-label attribute. For image links, ensure the <img> has a descriptive alt attribute.',
    );
  }

  // ── 12. WORDPRESS: no SEO plugin ─────────────────────────────────────────────
  if (page.isWordPress && page.wordPressSeoPlugin === 'none') {
    push(
      'Warning', 'technical',
      'WordPress detected but no SEO plugin found. Without one, title tags, meta descriptions, canonical URLs, and structured data are likely missing or unoptimised.',
      'Install Yoast SEO (free, 10M+ sites) or Rank Math (free, feature-rich). Both handle title templates, meta descriptions, canonical tags, og:image, XML sitemaps, and structured data automatically — fixing many of the issues on this page in one step.',
    );
  }

  return issues;
}

// ── WordPress-specific fix builder ──────────────────────────────────────────────
function buildWpFix(
  page: SanitizedPage,
  _context: string,
  noPluginFix: string,
  yoastFix: string,
  rankMathFix: string,
  aioseoFix: string,
): string {
  switch (page.wordPressSeoPlugin) {
    case 'yoast': return `WordPress + Yoast SEO: ${yoastFix}`;
    case 'rank-math': return `WordPress + Rank Math: ${rankMathFix}`;
    case 'aioseo': return `WordPress + All in One SEO: ${aioseoFix}`;
    case 'seopress': return `WordPress + SEOPress: use the SEOPress meta box below the post editor to set this field.`;
    default: return `WordPress (no SEO plugin): ${noPluginFix}`;
  }
}
