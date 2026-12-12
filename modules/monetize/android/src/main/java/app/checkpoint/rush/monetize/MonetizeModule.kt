package app.checkpoint.rush.monetize

import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.PendingPurchasesParams
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams
import com.google.android.gms.ads.AdError
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.FullScreenContentCallback
import com.google.android.gms.ads.LoadAdError
import com.google.android.gms.ads.MobileAds
import com.google.android.gms.ads.interstitial.InterstitialAd
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback
import com.google.android.gms.ads.rewarded.RewardedAd
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback
import com.google.android.ump.ConsentInformation
import com.google.android.ump.ConsentRequestParameters
import com.google.android.ump.UserMessagingPlatform
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// All billing and ad calls run on the main thread (Play's callbacks arrive there too).
// Play Billing (one non-consumable product: the Supporter pack) and AdMob
// (interstitials + rewarded) behind Google's consent form. Like PlayGames,
// every call resolves with a plain value and never rejects, so the game keeps
// working when billing or ads are unavailable.
class MonetizeModule : Module() {
  private val activity get() = appContext.currentActivity
  private val context get() = appContext.reactContext?.applicationContext

  // ---------- Billing ----------
  private var billing: BillingClient? = null
  private var purchasePromise: Promise? = null
  private var purchaseProduct: String? = null
  private val details = mutableMapOf<String, ProductDetails>()

  private fun acknowledge(p: Purchase) {
    if (p.purchaseState == Purchase.PurchaseState.PURCHASED && !p.isAcknowledged) {
      val params = AcknowledgePurchaseParams.newBuilder().setPurchaseToken(p.purchaseToken).build()
      billing?.acknowledgePurchase(params) { _ -> }
    }
  }

  private val purchasesListener = PurchasesUpdatedListener { result, purchases ->
    val promise = purchasePromise ?: run {
      purchases?.forEach { acknowledge(it) }
      return@PurchasesUpdatedListener
    }
    purchasePromise = null
    val outcome = when (result.responseCode) {
      BillingClient.BillingResponseCode.OK -> {
        val wanted = purchaseProduct
        val mine = purchases?.firstOrNull { wanted != null && it.products.contains(wanted) }
        purchases?.forEach { acknowledge(it) }
        when (mine?.purchaseState) {
          Purchase.PurchaseState.PURCHASED -> "purchased"
          Purchase.PurchaseState.PENDING -> "pending"
          else -> "error"
        }
      }
      BillingClient.BillingResponseCode.USER_CANCELED -> "cancelled"
      BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED -> "owned"
      else -> "error"
    }
    promise.resolve(outcome)
  }

  // Runs block with a connected client (null if billing is unavailable).
  // Calls that arrive while connecting wait for the same connection.
  private val waiting = mutableListOf<(BillingClient?) -> Unit>()
  private var connecting = false

  private fun withBilling(block: (BillingClient?) -> Unit) {
    val ctx = context ?: return block(null)
    val existing = billing
    if (existing != null && existing.isReady) return block(existing)
    waiting.add(block)
    if (connecting) return
    connecting = true
    val client = existing ?: BillingClient.newBuilder(ctx)
      .setListener(purchasesListener)
      .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
      .enableAutoServiceReconnection()
      .build()
      .also { billing = it }
    client.startConnection(object : BillingClientStateListener {
      override fun onBillingSetupFinished(result: BillingResult) {
        connecting = false
        val ready = if (result.responseCode == BillingClient.BillingResponseCode.OK) client else null
        val calls = waiting.toList()
        waiting.clear()
        calls.forEach { it(ready) }
      }
      override fun onBillingServiceDisconnected() {}
    })
  }

  private fun queryDetails(client: BillingClient, productId: String, done: (ProductDetails?) -> Unit) {
    details[productId]?.let { return done(it) }
    val params = QueryProductDetailsParams.newBuilder()
      .setProductList(
        listOf(
          QueryProductDetailsParams.Product.newBuilder()
            .setProductId(productId)
            .setProductType(BillingClient.ProductType.INAPP)
            .build(),
        ),
      )
      .build()
    client.queryProductDetailsAsync(params) { result, queryResult ->
      val pd = if (result.responseCode == BillingClient.BillingResponseCode.OK)
        queryResult.productDetailsList.firstOrNull { it.productId == productId } else null
      if (pd != null) details[productId] = pd
      done(pd)
    }
  }

  // ---------- Ads ----------
  private var adsStarted = false
  private var interstitialUnit: String? = null
  private var rewardedUnit: String? = null
  private var interstitial: InterstitialAd? = null
  private var rewarded: RewardedAd? = null
  private var loadingInterstitial = false
  private var loadingRewarded = false

  private fun consentInfo(): ConsentInformation? = context?.let { UserMessagingPlatform.getConsentInformation(it) }

  private fun loadInterstitial() {
    val act = activity ?: return
    val unit = interstitialUnit ?: return
    if (!adsStarted || interstitial != null || loadingInterstitial) return
    loadingInterstitial = true
    InterstitialAd.load(act, unit, AdRequest.Builder().build(), object : InterstitialAdLoadCallback() {
      override fun onAdLoaded(ad: InterstitialAd) {
        interstitial = ad
        loadingInterstitial = false
      }
      override fun onAdFailedToLoad(error: LoadAdError) {
        loadingInterstitial = false
      }
    })
  }

  private fun loadRewarded() {
    val act = activity ?: return
    val unit = rewardedUnit ?: return
    if (!adsStarted || rewarded != null || loadingRewarded) return
    loadingRewarded = true
    RewardedAd.load(act, unit, AdRequest.Builder().build(), object : RewardedAdLoadCallback() {
      override fun onAdLoaded(ad: RewardedAd) {
        rewarded = ad
        loadingRewarded = false
      }
      override fun onAdFailedToLoad(error: LoadAdError) {
        loadingRewarded = false
      }
    })
  }

  override fun definition() = ModuleDefinition {
    Name("Monetize")

    // ----- Billing -----

    // Product IDs this Google account owns right now ({ ok, products }).
    // ok=false means Play couldn't be reached: keep the cached state, don't revoke.
    // Also acknowledges any purchase that finished while the app was closed.
    AsyncFunction("ownedProducts") { promise: Promise ->
      withBilling { client ->
        if (client == null) return@withBilling promise.resolve(mapOf("ok" to false, "products" to emptyList<String>()))
        val params = QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build()
        client.queryPurchasesAsync(params) { result, purchases ->
          if (result.responseCode != BillingClient.BillingResponseCode.OK) {
            return@queryPurchasesAsync promise.resolve(mapOf("ok" to false, "products" to emptyList<String>()))
          }
          val owned = mutableListOf<String>()
          for (p in purchases) {
            if (p.purchaseState == Purchase.PurchaseState.PURCHASED) {
              acknowledge(p)
              owned.addAll(p.products)
            }
          }
          promise.resolve(mapOf("ok" to true, "products" to owned))
        }
      }
    }.runOnQueue(Queues.MAIN)

    // Localised price string (e.g. "$2.99", "2,99 €"), or null if unavailable.
    AsyncFunction("productPrice") { productId: String, promise: Promise ->
      withBilling { client ->
        if (client == null) return@withBilling promise.resolve(null)
        queryDetails(client, productId) { pd ->
          val offer = pd?.oneTimePurchaseOfferDetailsList?.firstOrNull()
          promise.resolve(offer?.formattedPrice)
        }
      }
    }.runOnQueue(Queues.MAIN)

    // Opens Google's purchase sheet. Resolves "purchased" | "pending" |
    // "cancelled" | "owned" | "unavailable" | "error".
    AsyncFunction("purchase") { productId: String, promise: Promise ->
      val act = activity ?: return@AsyncFunction promise.resolve("unavailable")
      if (purchasePromise != null) return@AsyncFunction promise.resolve("error")
      withBilling { client ->
        if (client == null) return@withBilling promise.resolve("unavailable")
        queryDetails(client, productId) { pd ->
          if (pd == null) return@queryDetails promise.resolve("unavailable")
          val offer = pd.oneTimePurchaseOfferDetailsList?.firstOrNull()
          val productParams = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(pd)
          offer?.offerToken?.let { productParams.setOfferToken(it) }
          val flow = BillingFlowParams.newBuilder().setProductDetailsParamsList(listOf(productParams.build())).build()
          purchasePromise = promise
          purchaseProduct = productId
          val launch = client.launchBillingFlow(act, flow)
          if (launch.responseCode != BillingClient.BillingResponseCode.OK && purchasePromise === promise) {
            purchasePromise = null
            promise.resolve(
              if (launch.responseCode == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) "owned" else "error",
            )
          }
        }
      }
    }.runOnQueue(Queues.MAIN)

    // ----- Consent + ads -----

    // Asks Google's consent form when the law requires it (EEA/UK/some US
    // states), then starts AdMob if ads may be requested. Resolves
    // { canRequestAds, privacyOptions } (privacyOptions: show a "Privacy
    // choices" button in Settings).
    AsyncFunction("startAds") { interstitialId: String, rewardedId: String, promise: Promise ->
      val act = activity
      val info = consentInfo()
      if (act == null || info == null) {
        return@AsyncFunction promise.resolve(mapOf("canRequestAds" to false, "privacyOptions" to false))
      }
      interstitialUnit = interstitialId.ifEmpty { null }
      rewardedUnit = rewardedId.ifEmpty { null }
      val finish = {
        val can = info.canRequestAds()
        if (can && !adsStarted) {
          MobileAds.initialize(act) { _ -> }
          adsStarted = true
        }
        if (can) {
          loadInterstitial()
          loadRewarded()
        }
        promise.resolve(
          mapOf(
            "canRequestAds" to can,
            "privacyOptions" to (info.privacyOptionsRequirementStatus ==
              ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED),
          ),
        )
      }
      val params = ConsentRequestParameters.Builder().build()
      info.requestConsentInfoUpdate(
        act,
        params,
        { UserMessagingPlatform.loadAndShowConsentFormIfRequired(act) { _ -> finish() } },
        { _ -> finish() },
      )
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("showPrivacyOptions") { promise: Promise ->
      val act = activity ?: return@AsyncFunction promise.resolve(false)
      UserMessagingPlatform.showPrivacyOptionsForm(act) { error -> promise.resolve(error == null) }
    }.runOnQueue(Queues.MAIN)

    Function("interstitialReady") { interstitial != null }
    Function("rewardedReady") { rewarded != null }

    // Shows a loaded interstitial. Resolves true once it's closed, false if none was ready.
    AsyncFunction("showInterstitial") { promise: Promise ->
      val act = activity
      val ad = interstitial
      if (act == null || ad == null) {
        loadInterstitial()
        return@AsyncFunction promise.resolve(false)
      }
      interstitial = null
      ad.fullScreenContentCallback = object : FullScreenContentCallback() {
        override fun onAdDismissedFullScreenContent() {
          loadInterstitial()
          promise.resolve(true)
        }
        override fun onAdFailedToShowFullScreenContent(error: AdError) {
          loadInterstitial()
          promise.resolve(false)
        }
      }
      ad.show(act)
    }.runOnQueue(Queues.MAIN)

    // Shows a loaded rewarded ad. Resolves "earned" | "skipped" | "unavailable".
    AsyncFunction("showRewarded") { promise: Promise ->
      val act = activity
      val ad = rewarded
      if (act == null || ad == null) {
        loadRewarded()
        return@AsyncFunction promise.resolve("unavailable")
      }
      rewarded = null
      var earned = false
      ad.fullScreenContentCallback = object : FullScreenContentCallback() {
        override fun onAdDismissedFullScreenContent() {
          loadRewarded()
          promise.resolve(if (earned) "earned" else "skipped")
        }
        override fun onAdFailedToShowFullScreenContent(error: AdError) {
          loadRewarded()
          promise.resolve("unavailable")
        }
      }
      ad.show(act) { _ -> earned = true }
    }.runOnQueue(Queues.MAIN)

    // Called when the app returns to the foreground or a screen wants ads warm.
    Function("preloadAds") {
      activity?.runOnUiThread {
        loadInterstitial()
        loadRewarded()
      }
      Unit
    }
  }
}
