export function CommunityBanner({ className = "" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/community.svg"
      alt="Neighbours of all ages chatting happily around a table in an HDB estate"
      width={400}
      height={200}
      className={`block w-full h-auto rounded-2xl ${className}`}
    />
  );
}
