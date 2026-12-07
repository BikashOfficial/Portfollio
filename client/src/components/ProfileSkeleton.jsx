import React from 'react'

const ProfileSkeleton = () => {
    return (
        <>
            <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950">

                {/* Animated pixel grid */}
                <div className="absolute inset-0 grid grid-cols-10 grid-rows-10 gap-[3px] p-1">
                    {Array.from({ length: 100 }, (_, i) => (
                        <div
                            key={i}
                            className={`animate-pulse ${[
                                    "bg-zinc-800",
                                    "bg-zinc-700",
                                    "bg-zinc-600",
                                    "bg-zinc-900",
                                ][i % 4]
                                }`}
                            style={{
                                animationDelay: `${(i * 137) % 2000}ms`,
                                animationDuration: "2s",
                            }}
                        />
                    ))}
                </div>

                {/* Center loading content */}
                <div className="relative z-10 flex flex-col items-center gap-4 rounded-xl bg-zinc-950/85 p-5">

                    <svg
                        className="h-12 w-12 text-zinc-400"
                        viewBox="0 0 16 16"
                        fill="currentColor"
                        shapeRendering="crispEdges"
                    >
                        <path d="M1 1h14v1H1zM1 14h14v1H1zM1 2h1v12H1zM14 2h1v12h-1zM4 4h3v3H4zM2 12h2v2H2zM4 10h2v4H4zM6 8h2v6H6zM8 10h2v4H8zM10 7h2v7h-2zM12 9h2v5h-2z" />
                    </svg>

                    <span className="animate-pulse font-mono text-xs font-medium uppercase tracking-[0.2em] text-zinc-300">
                        Loading...
                    </span>

                </div>
            </div>
        </>
    )
}

export default ProfileSkeleton