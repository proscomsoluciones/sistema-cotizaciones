import { Head, router } from '@inertiajs/react';
import { Download } from 'lucide-react';
import { useState } from 'react';
import QuotationDetails from '@/components/quotation-details';
import { QuotationStatusBadge } from '@/components/quotation-status-badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { approve, pdf, reject } from '@/routes/public/quotations';
import type { Quotation } from '@/types/models';

export default function QuotationApprove({
    quotation,
    canRespond,
}: {
    quotation: Quotation;
    canRespond: boolean;
}) {
    const [processing, setProcessing] = useState(false);

    function respond(action: 'approve' | 'reject') {
        setProcessing(true);
        const url =
            action === 'approve'
                ? approve(quotation.approval_token!).url
                : reject(quotation.approval_token!).url;

        router.post(url, {}, { onFinish: () => setProcessing(false) });
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
            <Head title={`Cotización ${quotation.folio}`} />

            <Card className="w-full max-w-4xl">
                <CardHeader className="space-y-4">
                    <div className="w-fit rounded-md bg-white px-3 py-2">
                        <img
                            src="/images/proscom-logo.png"
                            alt="Proscom"
                            className="h-6 w-auto"
                        />
                    </div>
                    <div className="flex flex-row items-center justify-between">
                        <div>
                            <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                Propuesta comercial N° {quotation.folio}
                            </p>
                            <CardTitle className="text-xl">
                                {quotation.title ||
                                    `Cotización ${quotation.folio}`}
                            </CardTitle>
                            <CardDescription>
                                Para {quotation.client.name}
                            </CardDescription>
                        </div>
                        <QuotationStatusBadge status={quotation.status} />
                    </div>
                </CardHeader>
                <CardContent className="space-y-6">
                    <QuotationDetails quotation={quotation} />

                    <Button
                        variant="default"
                        size="default"
                        asChild
                        className="w-full gap-2 shadow-xs sm:w-auto"
                    >
                        <a
                            href={pdf(quotation.approval_token!).url}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            <Download className="h-4 w-4" /> Descargar PDF
                            Cotización
                        </a>
                    </Button>

                    {quotation.valid_until && (
                        <p className="text-sm text-muted-foreground">
                            Esta cotización es válida hasta el{' '}
                            {quotation.valid_until}.
                        </p>
                    )}

                    {canRespond ? (
                        <div className="flex justify-end gap-2">
                            <RespondDialog
                                action="reject"
                                processing={processing}
                                onConfirm={() => respond('reject')}
                            />
                            <RespondDialog
                                action="approve"
                                processing={processing}
                                onConfirm={() => respond('approve')}
                            />
                        </div>
                    ) : (
                        <p className="rounded-lg border bg-muted/50 p-3 text-sm text-muted-foreground">
                            {quotation.status === 'approved' &&
                                'Ya aprobaste esta cotización. Pronto recibirás el contrato correspondiente.'}
                            {quotation.status === 'rejected' &&
                                'Has rechazado esta cotización.'}
                            {quotation.status === 'draft' &&
                                'Esta cotización todavía no ha sido enviada.'}
                            {quotation.status === 'expired' &&
                                'Esta cotización ha expirado.'}
                        </p>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

function RespondDialog({
    action,
    processing,
    onConfirm,
}: {
    action: 'approve' | 'reject';
    processing: boolean;
    onConfirm: () => void;
}) {
    const isApprove = action === 'approve';

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button variant={isApprove ? 'default' : 'outline'}>
                    {isApprove ? 'Aprobar cotización' : 'Rechazar'}
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogTitle>
                    {isApprove
                        ? '¿Aprobar esta cotización?'
                        : '¿Rechazar esta cotización?'}
                </DialogTitle>
                <DialogDescription>
                    {isApprove
                        ? 'Al aprobar, se generará automáticamente el contrato correspondiente.'
                        : 'Esta acción notificará que no deseas continuar con esta cotización.'}
                </DialogDescription>
                <DialogFooter className="gap-2">
                    <DialogClose asChild>
                        <Button variant="secondary">Cancelar</Button>
                    </DialogClose>
                    <Button
                        variant={isApprove ? 'default' : 'destructive'}
                        disabled={processing}
                        onClick={onConfirm}
                    >
                        Confirmar
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
