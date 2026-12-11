/** Offer each original file through the authenticated download route. */
export function ReceiptLinks({ url, hasSecond }: { url: string; hasSecond: boolean }) {
  const links = hasSecond ? [url, `${url}?file=2`] : [url];
  return (
    <div className="flex flex-wrap gap-x-4">
      {links.map((href, index) => (
        <a
          key={href}
          href={href}
          className="text-primary inline-flex min-h-11 items-center text-sm font-medium"
        >
          {hasSecond ? `Ver comprobante ${index + 1}` : "Ver comprobante"}
        </a>
      ))}
    </div>
  );
}
