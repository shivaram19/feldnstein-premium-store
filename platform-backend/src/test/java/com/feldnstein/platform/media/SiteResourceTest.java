package com.feldnstein.platform.media;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.feldnstein.platform.gaanugu.catalog.OilProduct;
import com.feldnstein.platform.gaanugu.catalog.ProductVariant;
import com.feldnstein.platform.gaanugu.settings.PriceConfig;
import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;
import jakarta.ws.rs.core.Response;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

@QuarkusTest
class SiteResourceTest {

    @Inject SiteResource site;

    @Test
    @SuppressWarnings("unchecked")
    void catalogPricePicksLatestEffectiveConfig() {
        long stamp = System.nanoTime();
        long variantId = QuarkusTransaction.requiringNew().call(() -> {
            OilProduct product = new OilProduct();
            product.code = "SITE-P-" + stamp;
            product.name = "Site Product " + stamp;
            product.oilSource = OilProduct.OilSource.SUNFLOWER;
            product.persist();

            ProductVariant variant = new ProductVariant();
            variant.product = product;
            variant.sku = "SITE-V-" + stamp;
            variant.sizeMl = 500;
            variant.bottleType = ProductVariant.BottleType.GLASS;
            variant.capType = ProductVariant.CapType.ROPP;
            variant.persist();

            persistSellingPrice(variant, "100.00", LocalDate.of(2020, 1, 1));
            persistSellingPrice(variant, "150.00", LocalDate.of(2025, 1, 1));
            return variant.id;
        });

        QuarkusTransaction.requiringNew().run(() -> {
            site.evictCaches();
            Response response = site.products();
            assertEquals(200, response.getStatus());
            List<Map<String, Object>> products = (List<Map<String, Object>>) response.getEntity();
            Map<String, Object> mine = products.stream()
                    .filter(p -> p.get("code").equals("SITE-P-" + stamp)).findFirst().orElseThrow();
            List<Map<String, Object>> variants = (List<Map<String, Object>>) mine.get("variants");
            Map<String, Object> vm = variants.stream()
                    .filter(v -> v.get("id").equals(variantId)).findFirst().orElseThrow();
            assertNotNull(vm.get("price"));
            assertEquals(new BigDecimal("150.00"), vm.get("price"),
                    "catalog must show the latest effective selling price, same as Pricing charges");
        });
    }

    @Test
    @SuppressWarnings("unchecked")
    void catalogOrdersBySortRankAndExposesLiveSignals() {
        long stamp = System.nanoTime();
        QuarkusTransaction.requiringNew().run(() -> {
            OilProduct later = new OilProduct();
            later.code = "SITE-R2-" + stamp;
            later.name = "Rank Later " + stamp;
            later.oilSource = OilProduct.OilSource.SESAME;
            later.sortRank = 20;
            later.persist();
            ProductVariant v2 = new ProductVariant();
            v2.product = later;
            v2.sku = "SITE-R2V-" + stamp;
            v2.sizeMl = 250;
            v2.bottleType = ProductVariant.BottleType.GLASS;
            v2.capType = ProductVariant.CapType.ROPP;
            v2.persist();
            persistSellingPrice(v2, "99.00", LocalDate.of(2025, 1, 1));

            OilProduct first = new OilProduct();
            first.code = "SITE-R1-" + stamp;
            first.name = "Rank First " + stamp;
            first.oilSource = OilProduct.OilSource.COCONUT;
            first.sortRank = 10;
            first.persist();
            ProductVariant v1 = new ProductVariant();
            v1.product = first;
            v1.sku = "SITE-R1V-" + stamp;
            v1.sizeMl = 500;
            v1.bottleType = ProductVariant.BottleType.GLASS;
            v1.capType = ProductVariant.CapType.ROPP;
            v1.persist();
            persistSellingPrice(v1, "199.00", LocalDate.of(2025, 1, 1));
        });

        QuarkusTransaction.requiringNew().run(() -> {
            site.evictCaches();
            Response response = site.products();
            List<Map<String, Object>> products = (List<Map<String, Object>>) response.getEntity();
            int iFirst = indexOfCode(products, "SITE-R1-" + stamp);
            int iLater = indexOfCode(products, "SITE-R2-" + stamp);
            assertTrue(iFirst < iLater, "sortRank 10 must lead sortRank 20 in the catalog strip");

            Map<String, Object> mine = products.get(iFirst);
            assertEquals(10, ((Number) mine.get("sortRank")).intValue());
            List<Map<String, Object>> variants = (List<Map<String, Object>>) mine.get("variants");
            Map<String, Object> vm = variants.get(0);
            assertNotNull(vm.get("available"), "every catalog variant must expose live sellable units");
            assertEquals(0L, ((Number) vm.get("available")).longValue(),
                    "a variant with no stock positions has 0 sellable units");
        });
    }

    private static int indexOfCode(List<Map<String, Object>> products, String code) {
        for (int i = 0; i < products.size(); i++) {
            if (code.equals(products.get(i).get("code"))) return i;
        }
        throw new AssertionError("product not in catalog: " + code);
    }

    private static void persistSellingPrice(ProductVariant variant, String amount, LocalDate effectiveFrom) {
        PriceConfig cfg = new PriceConfig();
        cfg.variant = variant;
        cfg.priceType = PriceConfig.PriceType.SELLING;
        cfg.amount = new BigDecimal(amount);
        cfg.gstPct = new BigDecimal("5.00");
        cfg.effectiveFrom = effectiveFrom;
        cfg.persist();
    }
}
