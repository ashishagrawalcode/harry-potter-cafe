export function HouseCrest({ color, className = "" }: { color: string; className?: string }) {
    return (
        <svg viewBox="0 0 48 56" fill="none" className={className} aria-hidden="true">
            <path
                d="M24 2 44 9v19c0 14-10 23-20 26C14 51 4 42 4 28V9z"
                fill={color}
                fillOpacity="0.16"
                stroke={color}
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
            <polygon
                points="24,16 27.23,24.55 36.36,24.98 29.23,30.7 31.64,39.52 24,34.5 16.36,39.52 18.77,30.7 11.64,24.98 20.77,24.55"
                fill={color}
            />
        </svg>
    );
}