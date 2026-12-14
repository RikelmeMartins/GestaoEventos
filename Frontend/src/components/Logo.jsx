export default function Logo({ tamanho = 40, clara = false, className = "" }) {
    const fundo = clara ? "#ffffff" : "#5b4fd9";
    const letra = clara ? "#5b4fd9" : "#ffffff";
    const ponto = clara ? "#f5a524" : "#ffc94d";

    return (
        <svg
            width={tamanho}
            height={tamanho}
            viewBox="0 0 32 32"
            className={className}
            aria-hidden="true"
            focusable="false"
        >
            <rect width="32" height="32" rx="8" fill={fundo} />
            <path
                d="M10.5 24.5V8.5h5.5a5.5 5.5 0 0 1 0 11h-5.5"
                fill="none"
                stroke={letra}
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <circle cx="16" cy="14" r="1.7" fill={ponto} />
        </svg>
    );
}