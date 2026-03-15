import { useLoaderData } from "react-router";
import { useState } from "react";
import styles from "../styles/productDetails.module.css";

export const loader = async ({ params }) => {
	const handleOrId = params.id || "demo-1";

	const domain = process.env.SHOPIFY_STORE_DOMAIN;
	const token = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN;
	const storefrontUrl = process.env.SHOPIFY_STOREFRONT_API_URL ||
		(domain ? `https://${domain}/api/2024-10/graphql.json` : null);

	if (!storefrontUrl || !token) {
		// Fallback to mock data when env vars are not configured
		const product = {
			id: handleOrId,
			title: "Minimalist Leather Bag",
			category: "Accessories",
			price: 129.0,
			description:
				"A handcrafted minimalist leather bag. Spacious, durable, and stylish — perfect for daily carry.",
			images: [
				"/images/product-1.jpg",
				"/images/product-2.jpg",
				"/images/product-3.jpg",
				"/images/product-4.jpg",
			],
		};
		return { product, source: "mock" };
	}

	const query = `query productByHandle($handle: String!) {\n  productByHandle(handle: $handle) {\n    id\n    title\n    description\n    productType\n    images(first: 10) { edges { node { url altText } } }\n    variants(first:1) { edges { node { price } } }\n  }\n}`;

	const variables = { handle: handleOrId };

	const resp = await fetch(storefrontUrl, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"X-Shopify-Storefront-Access-Token": token,
		},
		body: JSON.stringify({ query, variables }),
	});

	if (!resp.ok) {
		throw new Error(`Shopify Storefront API error: ${resp.status}`);
	}

	const data = await resp.json();
	const node = data?.data?.productByHandle;

	if (!node) {
		throw new Response("Product not found", { status: 404 });
	}

	const images = (node.images?.edges || []).map((e) => e.node.url);
	const priceRaw = node.variants?.edges?.[0]?.node?.price ?? null;

	const product = {
		id: node.id,
		title: node.title,
		category: node.productType || "",
		price: priceRaw ? parseFloat(priceRaw) : null,
		description: node.description || "",
		images,
	};

	return { product, source: "shopify" };
};

export default function ProductPage() {
	const { product } = useLoaderData();
	const [index, setIndex] = useState(0);

	const prev = () => setIndex((i) => Math.max(0, i - 1));
	const next = () => setIndex((i) => Math.min(product.images.length - 1, i + 1));

	return (
		<div className={styles.container}>
			<div className={styles.mediaColumn}>
				<div className={styles.thumbs}>
					{product.images.map((src, i) => (
						<button
							key={src}
							className={i === index ? styles.thumbActive : styles.thumb}
							onClick={() => setIndex(i)}
							aria-label={`Show image ${i + 1}`}
						>
							<img src={src} alt={`${product.title} ${i + 1}`} />
						</button>
					))}
				</div>

				<div className={styles.viewer}>
					<div
						className={styles.slider}
						style={{ transform: `translateY(-${index * 100}%)` }}
					>
						{product.images.map((src) => (
							<div key={src} className={styles.slide}>
								<img src={src} alt={product.title} />
							</div>
						))}
					</div>
					<div className={styles.controls}>
						<button onClick={prev} disabled={index === 0} aria-label="Previous">
							▲
						</button>
						<div className={styles.dots}>
							{product.images.map((_, i) => (
								<button
									key={i}
									className={i === index ? styles.dotActive : styles.dot}
									onClick={() => setIndex(i)}
									aria-label={`Go to slide ${i + 1}`}
								/>
							))}
						</div>
						<button
							onClick={next}
							disabled={index === product.images.length - 1}
							aria-label="Next"
						>
							▼
						</button>
					</div>
				</div>
			</div>

			<div className={styles.detailsColumn}>
				<h1 className={styles.title}>{product.title}</h1>
				<div className={styles.meta}>
					<span className={styles.category}>{product.category}</span>
					<span className={styles.price}>${product.price.toFixed(2)}</span>
				</div>
				<p className={styles.description}>{product.description}</p>
				<div className={styles.actions}>
					<label className={styles.qtyLabel}>
						Quantity
						<select defaultValue={1} className={styles.qtySelect}>
							<option>1</option>
							<option>2</option>
							<option>3</option>
						</select>
					</label>
					{/* Polaris web component (if you've loaded Polaris web components) */}
					<polaris-button className={styles.addButton}>Add to cart</polaris-button>
					{/* Fallback native button for environments without Polaris web components */}
					<button className={styles.addButton + " " + styles.fallback}>Add to cart</button>
				</div>
			</div>
		</div>
	);
}
