import { Link, useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import { Swiper, SwiperSlide } from "swiper/react";
import { useState } from "react";
import "swiper/css";


export async function loader({ request }) {
const {admin} = await authenticate.admin(request);

const response = await admin.graphql(`
  #graphql
  query getProducts {
    products(first: 10, reverse: true) {
      edges {
        node {
          id
          title
          status
          featuredImage {
            id
            url
            altText
          }
          images(first: 6) {
            edges {
              node {
                id
                url
                altText
              }
            }
          }
        }
      }
    }
  }
`);

const json = await response.json();

return {
    products: json.data.products.edges.map(e => {
        const node = e.node;

        return {
            id: node.id,
            title: node.title,
            status: node.status,
            featuredImage: node.featruredImage?.images.edges[0]?.node.url || null,
            images: node.images.edges.map(img => img.node.url)
        }
    })
}

}






// Front end showing the products

export default function Products() {
const { products } = useLoaderData()
const [swiper, setSwiper] = useState({});

const statusTone = (status) => {
    switch (status) {
        case "ACTIVE":
            return "success";
        case "DRAFT":
            return "warning";
        case "ARCHIVED":
            return "critical";
        default:
            return "gray";
    }
}


const registerSwiper = (productId, swiperInstance) => {
    setSwiper(prev => ({ ...prev, [productId]: swiperInstance}) )
}

const hoverDot = (productId, index) => {
    const s = swiper[productId];
    if (s && typeof s.slideTo === "function") s.slideTo(index);
}


return(
       <s-page heading="Products" inlineSize="large">
        <a slot="primary-action" href="/app/products/new" style={{ textDecoration: "none" }}>
        <s-button variant="primary">Add Product</s-button>
        </a>

        <s-section>
            <div
            style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
                gap: "25px"
            }}
            >
             {products.map((p)=>{
                const id = p.id.replace("gid://shopify/Product/", "");
                const imgs = p.images.length ? p.images : (p.featruredImage ? [p.featruredImage] : ["https://via.placeholder.com/300x300?text=No+Image"])

                return (
                    <s-box
                    key={p.id}
                    padding="base"
                    borderWidth="base"
                    borderRadius="large"
                    background="surface"
                    >
                        <Link
                        to={`/app/products/${id}`}
                        style={{
                            textDecoration: "none",
                            color: "inherit",
                            display: "block"
                        }}
                        >

                            <div style={{ marginTop: "12px" }}>
                                <Swiper
                                onSwiper={(swiper) => registerSwiper(p.id, swiper)}
                                style={{ width: "100%", height: "180px", borderRadius: "12px", overflow: "hidden" }}
                                >
                                    {imgs.map((src, i)=>{
                                        <SwiperSlide key={i}>
                                            <img src={src}
                                            style={{ width:" 100%", height: "180px", objectFit: "cover" }}
                                            />
                                        </SwiperSlide>
                                    })}
                                </Swiper>
                            </div>

                            <div 
                            style={{ 
                                display: "flex",
                                gap: "8px",
                                justifyContent: "center",
                                marginBottom: "12px",
                             }}
                             aria-hidden="true"
                            >

                                {imgs.map((src,i)=>(
                                    <div
                                    key={i}
                                    onMouseEnter={() => hoverDot(p.id, i)}
                                    style={{
                                        width: "46px",
                                        height: "46px",
                                        borderRadius: "6px",
                                        overflow: "hidden",
                                        border: "1px solid #eee",
                                        cursor: "pointer",
                                    }}
                                    >
                                        <img src={src} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                    </div>
                                ))}
                            </div>

                            <div
                            style={{
                                fontSize: "16px",
                                fontWeight: 600,
                                marginBottom: "12px",
                                lineHeight: "20px",
                                height: "40px",
                                overflow: "hidden"
                            }}
                            >
                                {p.title}
                            </div>
                        </Link>

                        <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                        }}
                        >
                         <Link to={`/app/products/${id}`} style={{ textDecoration: "none" }}>
                           <s-badge tone={statusTone(p.status)}>{p.status}</s-badge>
                         </Link>

                         <Link to={`/app/products/${id}`} style={{ textDecoration: "none" }}>
                         <s-button size="slim" variant="secondary">View</s-button>
                         </Link>
                        </div>



                    </s-box>
                )


             })}
            </div>
        </s-section>

       </s-page>
)

}