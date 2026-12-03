<?php

return [
    'name' => 'PROSCOM SPA',
    'rut' => '78.497.846-K',
    'giro' => 'consultoría de informática y de gestión de instalaciones informáticas',
    'short_giro' => 'Software, Plataformas Web, Consultoría y Arriendo TI',
    'address' => 'Avenida Presidente Kennedy Nro. 5.600, Of. 507, comuna de Vitacura, Región Metropolitana',
    'short_address' => 'Av. Pdte. Kennedy 5600, Of. 507, Vitacura',
    'city' => 'Vitacura',
    'representative_name' => 'Juan Ramón Hamelec Cornejo Guerra',
    'representative_rut' => '15.066.470-5',
    'representative_reference' => 'Estatuto Actualizado de fecha 24 de agosto de 2026, del Registro de Empresas y Sociedades del Ministerio de Economía, Fomento y Turismo',
    'email' => 'jcornejo@proscom.cl',
    'phone' => '+56 9 7561 0245',
    'logo_path' => public_path('images/proscom-logo.png'),
    'logo_email_path' => storage_path('app/proscom-logo-email.png'),

    // Condiciones que se precargan en cada cotización nueva (se pueden editar por cotización).
    'default_quotation_conditions' => [
        [
            'title' => 'Alcance del valor',
            'description' => 'El monto cotizado incluye exclusivamente lo descrito en el detalle del trabajo. Cambios o funcionalidades adicionales se cotizan por separado.',
        ],
        [
            'title' => 'Equipamiento y servicios externos',
            'description' => 'Servicios de terceros como servidor/hosting, dominio, licencias o insumos son asumidos por el cliente, salvo que se indique expresamente en esta cotización.',
        ],
        [
            'title' => 'Garantía técnica',
            'description' => 'Incluye 30 días de soporte técnico y resolución de incidencias posteriores a la entrega conforme del sistema.',
        ],
        [
            'title' => 'Aprobación',
            'description' => 'La aprobación de esta cotización se entiende como autorización para iniciar el trabajo.',
        ],
    ],
];
