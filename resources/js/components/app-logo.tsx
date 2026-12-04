export default function AppLogo() {
    return (
        <div className="flex items-center rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 shadow-2xs transition-opacity hover:opacity-95 dark:bg-white">
            <img
                src="/images/proscom-logo.png"
                alt="Proscom - Soluciones Tecnológicas a Medida"
                className="h-7 w-auto object-contain"
            />
        </div>
    );
}
