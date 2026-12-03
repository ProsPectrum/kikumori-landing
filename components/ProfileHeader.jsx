function VerifiedBadge() {
  return (
    <span className="text-[#1d9bf0]" aria-label="Verified">
      <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
        <path d="M12 2l2.4 1.8 3 .2.9 2.9L20.5 9l-1.2 2.8 1.2 2.8-2.2 2-.9 2.9-3 .2L12 22l-2.4-1.8-3-.2-.9-2.9L3.5 15l1.2-2.8L3.5 9l2.2-2 .9-2.9 3-.2L12 2zm-1 12.5l5-5-1.4-1.4L11 11.7 9.4 10 8 11.4l3 3.1z" />
      </svg>
    </span>
  );
}

export default function ProfileHeader({
  creator,
  subtitle = "Exclusive Content",
  compact = false,
}) {
  const photo = creator.exclusiveSrc || creator.heroSrc || creator.avatarSrc;

  return (
    <div className="bg-white text-black">
      <div className={compact ? "h-28 bg-black" : "h-40 bg-black sm:h-48"} />
      <div className="-mt-16 flex flex-col items-center px-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo}
          alt={creator.avatarAlt || creator.name}
          className="h-32 w-32 rounded-full object-cover object-top ring-4 ring-white sm:h-36 sm:w-36"
        />
        <div className="mt-5 flex items-center gap-1.5">
          <h1 className="text-[28px] font-extrabold tracking-tight">{creator.name}</h1>
          <VerifiedBadge />
        </div>
        <p className="mt-1 text-[15px] font-medium text-neutral-400">{subtitle}</p>
      </div>
    </div>
  );
}
