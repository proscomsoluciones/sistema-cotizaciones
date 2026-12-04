<?php

namespace App\Http\Controllers;

use App\Enums\ProductCategory;
use App\Http\Requests\StoreProductRequest;
use App\Http\Requests\UpdateProductRequest;
use App\Models\Product;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function index(Request $request): Response
    {
        $perPage = in_array($request->integer('per_page'), [10, 25, 50, 100]) ? $request->integer('per_page') : 10;

        $status = in_array($request->string('status')->toString(), ['active', 'inactive'], true) ? $request->string('status')->toString() : null;

        $category = $request->string('category')->toString();
        $category = ProductCategory::tryFrom($category) || $category === 'none' ? $category : null;
        $type = in_array($request->string('type')->toString(), ['service', 'product'], true) ? $request->string('type')->toString() : null;

        $products = Product::query()
            // Cuántas cotizaciones distintas usan cada producto
            ->withCount(['quotationItems as quotations_count' => fn ($query) => $query->select(DB::raw('count(distinct quotation_id)'))])
            ->when($request->string('search')->toString(), function ($query, $search) {
                $query->where('name', 'like', "%{$search}%");
            })
            ->when($status, fn ($query) => $query->where('active', $status === 'active'))
            ->when($category, fn ($query) => $category === 'none' ? $query->whereNull('category') : $query->where('category', $category))
            ->when($type, fn ($query) => $query->where('type', $type))
            ->orderBy('name')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('productos/index', [
            'products' => $products,
            'filters' => [...$request->only('search'), 'status' => $status, 'category' => $category, 'type' => $type],
            'categories' => ProductCategory::options(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('productos/create');
    }

    public function store(StoreProductRequest $request): RedirectResponse
    {
        Product::create($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Producto creado correctamente.']);

        return to_route('productos.index');
    }

    public function edit(Product $product): Response
    {
        return Inertia::render('productos/edit', [
            'product' => $product,
        ]);
    }

    public function update(UpdateProductRequest $request, Product $product): RedirectResponse
    {
        $product->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Producto actualizado correctamente.']);

        return to_route('productos.index');
    }

    public function destroy(Product $product): RedirectResponse
    {
        $product->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Producto eliminado correctamente.']);

        return to_route('productos.index');
    }
}
