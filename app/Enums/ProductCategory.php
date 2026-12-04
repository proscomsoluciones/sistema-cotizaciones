<?php

namespace App\Enums;

/**
 * Categoría del catálogo, para filtrar y agrupar productos y servicios.
 */
enum ProductCategory: string
{
    case Development = 'development';
    case Web = 'web';
    case Integrations = 'integrations';
    case Hosting = 'hosting';
    case Support = 'support';
    case Consulting = 'consulting';
    case Hardware = 'hardware';

    public function label(): string
    {
        return match ($this) {
            self::Development => 'Desarrollo a medida',
            self::Web => 'Sitios web y e-commerce',
            self::Integrations => 'Integraciones',
            self::Hosting => 'Hosting e infraestructura',
            self::Support => 'Soporte y mantención',
            self::Consulting => 'Consultoría y capacitación',
            self::Hardware => 'Hardware y equipos',
        };
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    public static function options(): array
    {
        return array_map(fn (self $c) => ['value' => $c->value, 'label' => $c->label()], self::cases());
    }
}
