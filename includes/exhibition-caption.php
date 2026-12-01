<?php
/**
 * Safely render plain exhibition captions with optional external links.
 */
function renderExhibitionCaption($caption) {
    $caption = (string) $caption;

    if (stripos($caption, '<a') === false) {
        return htmlspecialchars($caption);
    }

    $links = [];
    $caption = preg_replace_callback(
        '~<a\b([^>]*)>(.*?)</a\s*>~is',
        function ($matches) use (&$links) {
            $href = '';
            if (preg_match('/\bhref\s*=\s*(["\'])(.*?)\1/is', $matches[1], $hrefMatch)) {
                $href = html_entity_decode($hrefMatch[2], ENT_QUOTES | ENT_HTML5, 'UTF-8');
            }

            $urlParts = $href !== '' ? parse_url($href) : false;
            $scheme = is_array($urlParts) ? strtolower($urlParts['scheme'] ?? '') : '';
            $isValidUrl = in_array($scheme, ['http', 'https'], true)
                && !empty($urlParts['host'])
                && filter_var($href, FILTER_VALIDATE_URL) !== false;

            $label = html_entity_decode(strip_tags($matches[2]), ENT_QUOTES | ENT_HTML5, 'UTF-8');
            if (!$isValidUrl) {
                return $label;
            }

            $token = '__EXHIBITION_CAPTION_LINK_' . count($links) . '__';
            $links[$token] = '<a href="' . htmlspecialchars($href, ENT_QUOTES, 'UTF-8') . '" target="_blank" rel="noopener noreferrer">'
                . htmlspecialchars($label, ENT_QUOTES, 'UTF-8')
                . '</a>';

            return $token;
        },
        $caption
    );

    $rendered = htmlspecialchars($caption);
    foreach ($links as $token => $linkHtml) {
        $rendered = str_replace(htmlspecialchars($token), $linkHtml, $rendered);
    }

    return $rendered;
}
