import Link from "next/link";

type RoleQuickLinkProps = {
  href: string;
  title: string;
  description: string;
  icon: "books" | "quiz" | "updates" | "home";
  delayClass?: string;
};

export default function RoleQuickLink({
  href,
  title,
  description,
  icon,
  delayClass,
}: RoleQuickLinkProps) {
  return (
    <Link
      href={href}
      className={`dashboard-fade-up rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md md:p-3 ${delayClass || ""}`}
    >
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
          <QuickLinkIcon type={icon} />
        </span>
        <h3 className="text-base font-bold text-zinc-900">{title}</h3>
      </div>

      <p className="mt-2 text-sm text-zinc-600">{description}</p>
    </Link>
  );
}

function QuickLinkIcon({ type }: { type: RoleQuickLinkProps["icon"] }) {
  const common = "h-4 w-4";

  if (type === "books") {
    return (
      <svg className={common} viewBox="0 0 20 20" fill="none" aria-hidden>
        <path
          d="M4 4.5A1.5 1.5 0 0 1 5.5 3H16v14H5.5A1.5 1.5 0 0 0 4 18.5V4.5Zm0 0V16"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (type === "quiz") {
    return (
      <svg className={common} viewBox="0 0 20 20" fill="none" aria-hidden>
        <path
          d="M7.5 7a2.5 2.5 0 1 1 3.2 2.4c-.7.24-1.2.9-1.2 1.65V12M10 15h.01M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (type === "home") {
    return (
      <svg className={common} viewBox="0 0 20 20" fill="none" aria-hidden>
        <path
          d="M3 9.5 10 4l7 5.5V16a1 1 0 0 1-1 1h-4.5v-4h-3v4H4a1 1 0 0 1-1-1V9.5Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg className={common} viewBox="0 0 20 20" fill="none" aria-hidden>
      <path
        d="M4 10h12M10 4v12"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
