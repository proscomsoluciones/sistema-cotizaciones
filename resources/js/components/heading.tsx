export default function Heading({
    title,
    description,
    variant = 'default',
}: {
    title: string;
    description?: string;
    variant?: 'default' | 'small';
}) {
    return (
        <header className={variant === 'small' ? 'space-y-0.5' : 'space-y-1'}>
            {variant === 'small' ? (
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                    {title}
                </h2>
            ) : (
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                    {title}
                </h1>
            )}
            {description && (
                <p className="text-sm text-muted-foreground">{description}</p>
            )}
        </header>
    );
}
