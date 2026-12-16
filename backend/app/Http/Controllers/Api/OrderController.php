<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderController extends Controller
{
    private const STATUS_FLOW = ['confirmed', 'packed', 'shipped', 'delivered'];

    public function index(Request $request): JsonResponse
    {
        $orders = $request->user()
            ->orders()
            ->with('items')
            ->get();

        return response()->json([
            'orders' => OrderResource::collection($orders),
        ]);
    }

    public function track(Request $request, string $orderNumber): JsonResponse
    {
        $email = strtolower(trim((string) $request->query('email', '')));

        $query = Order::with('items')
            ->where('order_number', strtoupper(trim($orderNumber)));

        if ($email !== '') {
            $query->where('customer_email', $email);
        }

        $order = $query->first();
        if (! $order) {
            return response()->json([
                'message' => 'No matching order found. Verify the order number and email.',
            ], 404);
        }

        return response()->json([
            'order' => new OrderResource($order),
            'timeline' => self::STATUS_FLOW,
        ]);
    }

    /**
     * Demo helper to step an order through Confirmed -> Packed -> Shipped -> Delivered
     */
    public function advanceStatus(string $orderNumber): JsonResponse
    {
        $order = Order::with('items')
            ->where('order_number', strtoupper(trim($orderNumber)))
            ->firstOrFail();

        $idx = array_search($order->status, self::STATUS_FLOW, true);
        $nextIdx = ($idx === false || $idx >= count(self::STATUS_FLOW) - 1) ? $idx : $idx + 1;
        $order->update(['status' => self::STATUS_FLOW[$nextIdx]]);

        return response()->json([
            'order' => new OrderResource($order->fresh('items')),
            'timeline' => self::STATUS_FLOW,
        ]);
    }
}
