import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 px-6">
      <div className="max-w-md w-full text-center">
        <h1 className="text-3xl font-semibold tracking-tight mb-2">Chess</h1>
        <p className="text-neutral-500 mb-10">Play a bot at any strength, or battle a friend.</p>

        <div className="flex flex-col gap-4">
          <Link
            href="/play/bot"
            className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-5 text-left hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors"
          >
            <p className="font-medium">Play vs Bot</p>
            <p className="text-sm text-neutral-500 mt-1">
              Set the bot&apos;s rating from beginner to master and play instantly.
            </p>
          </Link>

          <Link
            href="/play/online"
            className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-5 text-left hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors"
          >
            <p className="font-medium">1v1 with a friend</p>
            <p className="text-sm text-neutral-500 mt-1">Send an invite link and play in real time.</p>
          </Link>
        </div>
      </div>
    </div>
  );
}
