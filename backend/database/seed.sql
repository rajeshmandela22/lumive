
-- ShopEase sample data
-- Inserts 8 categories and 24 sample products into ecommerce_db.

USE ecommerce_db;

-- =========================================
-- 1. INSERT CATEGORIES
-- =========================================

INSERT INTO categories (category_name) VALUES
('Clothing'),
('Bags'),
('Shoes'),
('Furniture'),
('Home Decor'),
('Accessories'),
('Beauty & Skincare'),
('Watches')
ON DUPLICATE KEY UPDATE
    category_name = VALUES(category_name);


-- =========================================
-- 2. INSERT PRODUCTS
-- =========================================

INSERT INTO products (
    product_id,
    product_name,
    category_id,
    price,
    old_price,
    image_url,
    description,
    stock_quantity,
    is_active
)
VALUES

(1, 'Classic Beige Blazer',
 (SELECT category_id FROM categories WHERE category_name = 'Clothing'),
 2499.00, 2999.00,
 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=700&q=80',
 'A timeless tailored blazer for effortless elegance.', 20, TRUE),

(2, 'Elegant Summer Dress',
 (SELECT category_id FROM categories WHERE category_name = 'Clothing'),
 1899.00, 2299.00,
 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=700&q=80',
 'A graceful dress for comfortable everyday styling.', 20, TRUE),

(3, 'Minimal White Shirt',
 (SELECT category_id FROM categories WHERE category_name = 'Clothing'),
 1299.00, 1599.00,
 'https://images.unsplash.com/photo-1598554747436-c9293d6a588f?auto=format&fit=crop&w=700&q=80',
 'A versatile wardrobe essential.', 20, TRUE),

(4, 'Classic Leather Handbag',
 (SELECT category_id FROM categories WHERE category_name = 'Bags'),
 3999.00, 4599.00,
 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=700&q=80',
 'A structured handbag with a timeless silhouette.', 20, TRUE),

(5, 'Everyday Tote Bag',
 (SELECT category_id FROM categories WHERE category_name = 'Bags'),
 2499.00, 2999.00,
 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=700&q=80',
 'A spacious and stylish everyday companion.', 20, TRUE),

(6, 'Elegant Shoulder Bag',
 (SELECT category_id FROM categories WHERE category_name = 'Bags'),
 3299.00, 3799.00,
 'https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?auto=format&fit=crop&w=700&q=80',
 'A refined accessory for day-to-evening looks.', 20, TRUE),

(7, 'Classic Nude Heels',
 (SELECT category_id FROM categories WHERE category_name = 'Shoes'),
 2799.00, 3299.00,
 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=700&q=80',
 'Elegant heels for a sophisticated look.', 20, TRUE),

(8, 'Minimal White Sneakers',
 (SELECT category_id FROM categories WHERE category_name = 'Shoes'),
 2499.00, 2999.00,
 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=80',
 'Clean sneakers for everyday wear.', 20, TRUE),

(9, 'Classic Leather Loafers',
 (SELECT category_id FROM categories WHERE category_name = 'Shoes'),
 3499.00, 3999.00,
 'https://images.unsplash.com/photo-1531310197839-ccf54634509e?auto=format&fit=crop&w=700&q=80',
 'A polished footwear essential.', 20, TRUE),

(10, 'Modern Beige Sofa',
 (SELECT category_id FROM categories WHERE category_name = 'Furniture'),
 45999.00, 49999.00,
 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=700&q=80',
 'A contemporary sofa for a comfortable living space.', 20, TRUE),

(11, 'Minimal Accent Chair',
 (SELECT category_id FROM categories WHERE category_name = 'Furniture'),
 18999.00, 21999.00,
 'https://images.unsplash.com/photo-1598300053653-7d4a2d5b5e2d?auto=format&fit=crop&w=700&q=80',
 'A statement chair with modern styling.', 20, TRUE),

(12, 'Wooden Coffee Table',
 (SELECT category_id FROM categories WHERE category_name = 'Furniture'),
 12999.00, 14999.00,
 'https://images.unsplash.com/photo-1499933374294-4584851497cc?auto=format&fit=crop&w=700&q=80',
 'A warm wooden table for your living room.', 20, TRUE),

(13, 'Ceramic Flower Vase',
 (SELECT category_id FROM categories WHERE category_name = 'Home Decor'),
 1499.00, 1799.00,
 'https://images.unsplash.com/photo-1578500494198-246f612d3b3d?auto=format&fit=crop&w=700&q=80',
 'A sculptural vase for elegant interiors.', 20, TRUE),

(14, 'Designer Table Lamp',
 (SELECT category_id FROM categories WHERE category_name = 'Home Decor'),
 2999.00, 3499.00,
 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=700&q=80',
 'Soft lighting with a beautiful simple design.', 20, TRUE),

(15, 'Decorative Wall Art',
 (SELECT category_id FROM categories WHERE category_name = 'Home Decor'),
 1999.00, 2499.00,
 'https://images.unsplash.com/photo-1577083552431-6e5fd01aa342?auto=format&fit=crop&w=700&q=80',
 'An artistic finishing touch for your home.', 20, TRUE),

(16, 'Pearl Necklace',
 (SELECT category_id FROM categories WHERE category_name = 'Accessories'),
 1299.00, 1599.00,
 'https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=700&q=80',
 'A delicate accessory for timeless styling.', 20, TRUE),

(17, 'Classic Sunglasses',
 (SELECT category_id FROM categories WHERE category_name = 'Accessories'),
 999.00, 1299.00,
 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=700&q=80',
 'A versatile finishing touch.', 20, TRUE),

(18, 'Elegant Silk Scarf',
 (SELECT category_id FROM categories WHERE category_name = 'Accessories'),
 1599.00, 1899.00,
 'https://images.unsplash.com/photo-1601924994987-69e26d50dc26?auto=format&fit=crop&w=700&q=80',
 'A soft scarf for a refined look.', 20, TRUE),

(19, 'Hydrating Face Cream',
 (SELECT category_id FROM categories WHERE category_name = 'Beauty & Skincare'),
 899.00, 1099.00,
 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=700&q=80',
 'A skincare essential for your daily routine.', 20, TRUE),

(20, 'Luxury Skincare Serum',
 (SELECT category_id FROM categories WHERE category_name = 'Beauty & Skincare'),
 1299.00, 1599.00,
 'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&w=700&q=80',
 'A lightweight serum for your skincare collection.', 20, TRUE),

(21, 'Body Care Essentials',
 (SELECT category_id FROM categories WHERE category_name = 'Beauty & Skincare'),
 699.00, 899.00,
 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=700&q=80',
 'Everyday body care essentials.', 20, TRUE),

(22, 'Classic Gold Watch',
 (SELECT category_id FROM categories WHERE category_name = 'Watches'),
 5999.00, 6999.00,
 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=700&q=80',
 'A classic timepiece with a sophisticated finish.', 20, TRUE),

(23, 'Minimal Brown Watch',
 (SELECT category_id FROM categories WHERE category_name = 'Watches'),
 4499.00, 5299.00,
 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=700&q=80',
 'A minimal watch for everyday elegance.', 20, TRUE),

(24, 'Luxury Silver Watch',
 (SELECT category_id FROM categories WHERE category_name = 'Watches'),
 7999.00, 8999.00,
 'https://images.unsplash.com/photo-1539874754764-5a96559165b0?auto=format&fit=crop&w=700&q=80',
 'A refined timepiece with a timeless look.', 20, TRUE)

ON DUPLICATE KEY UPDATE
    product_name = VALUES(product_name),
    category_id = VALUES(category_id),
    price = VALUES(price),
    old_price = VALUES(old_price),
    image_url = VALUES(image_url),
    description = VALUES(description),
    stock_quantity = VALUES(stock_quantity),
    is_active = VALUES(is_active);
