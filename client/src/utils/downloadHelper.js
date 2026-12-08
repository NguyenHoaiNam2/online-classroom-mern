import axiosClient from '../api/axiosClient';

function normalizeDownloadUrl(url) {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  const trimmed = url.trim();
  if (trimmed.startsWith('/api/')) {
    return trimmed.slice(4);
  }
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

function parseFilenameFromDisposition(disposition, fallbackFileName) {
  if (typeof disposition === 'string' && disposition.length > 0) {
    const utf8Match = disposition.match(/filename\*\s*=\s*(?:UTF-8|utf-8)''([^;\r\n]+)/i);
    if (utf8Match?.[1]) {
      try {
        return decodeURIComponent(utf8Match[1].trim());
      } catch {
        return utf8Match[1].trim();
      }
    }

    const asciiMatch = disposition.match(/filename\s*=\s*"?([^";\r\n]+)"?/i);
    if (asciiMatch?.[1]) {
      return asciiMatch[1].trim();
    }
  }

  return fallbackFileName || 'tai-lieu';
}

export async function downloadFile(url, fallbackFileName = 'tai-lieu') {
  try {
    const normalizedUrl = normalizeDownloadUrl(url);
    const response = await axiosClient.get(normalizedUrl, {
      responseType: 'blob'
    });

    const contentDisposition =
      response.headers?.['content-disposition'] ||
      response.headers?.['Content-Disposition'];
    const fileName = parseFilenameFromDisposition(
      contentDisposition,
      fallbackFileName
    );

    const blob = new Blob([response.data], {
      type: response.headers?.['content-type'] || 'application/octet-stream'
    });
    const blobUrl = window.URL.createObjectURL(blob);

    try {
      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', fileName);
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      window.setTimeout(() => {
        window.URL.revokeObjectURL(blobUrl);
      }, 1000);
    }

    return fileName;
  } catch (err) {
    if (err?.response?.data instanceof Blob) {
      try {
        const text = await err.response.data.text();
        const parsed = JSON.parse(text);
        if (parsed?.message) {
          throw new Error(parsed.message);
        }
      } catch (parseErr) {
        if (parseErr instanceof Error && parseErr.message && !parseErr.message.startsWith('Unexpected')) {
          throw parseErr;
        }
      }
    }
    throw new Error(
      err?.response?.data?.message || err?.message || 'Không thể tải tệp xuống'
    );
  }
}

export default downloadFile;
