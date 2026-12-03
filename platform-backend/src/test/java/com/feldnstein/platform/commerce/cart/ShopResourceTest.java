package com.feldnstein.platform.commerce.cart;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;
import jakarta.ws.rs.core.Response;
import java.util.Map;
import org.junit.jupiter.api.Test;

@QuarkusTest
class ShopResourceTest {

    @Inject ShopResource shop;

    @Test
    @SuppressWarnings("unchecked")
    void subscriptionToggleCreatesCartWhenNoneExists() {
        // The PDP's Subscribe & Save switch is reachable before the first
        // add-to-cart; a 400 there left the switch silently stuck off.
        QuarkusTransaction.requiringNew().run(() -> {
            Response response = shop.subscription(null, new ShopResource.SubscriptionRequest(true));
            assertEquals(200, response.getStatus(),
                    "subscription toggle must create a cart like /cart/add does");
            Map<String, Object> view = (Map<String, Object>) response.getEntity();
            assertNotNull(view.get("token"), "a fresh cart token must come back so the client can keep it");
            assertEquals(Boolean.TRUE, view.get("subscribe"));
        });
    }
}
