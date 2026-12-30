from django.urls import path

from core.routes import auth, businesses, contacts, health, platform, reviews, search, tenant

urlpatterns = [
    path("health", health.health),
    path("api/health", health.health),
    path("api/tenant/bootstrap", tenant.tenant_bootstrap),
    path("api/tenant/taxonomies", tenant.tenant_taxonomies),
    path("api/auth/otp/request", auth.auth_otp_request),
    path("api/auth/otp/verify", auth.auth_otp_verify),
    path("api/auth/refresh", auth.auth_refresh),
    path("api/auth/logout", auth.auth_logout),
    path("api/auth/me", auth.auth_me),
    path("api/profile", auth.profile_view),
    path("api/members/<str:uid>/role", auth.member_update_role),
    path("api/businesses", businesses.businesses_collection),
    path("api/businesses/on-behalf", businesses.business_on_behalf),
    path("api/businesses/<str:business_id>/claim/request",
         businesses.business_claim_request),
    path("api/businesses/<str:business_id>/claim/verify",
         businesses.business_claim_verify),
    path("api/businesses/review", reviews.review_queue),
    path("api/businesses/<str:business_id>/review", reviews.review_business),
    path("api/businesses/<str:business_id>", businesses.business_detail),
    path("api/contacts", contacts.contacts_collection),
    path("api/contacts/import", contacts.contacts_import),
    path("api/contacts/<str:contact_id>", contacts.contact_detail),
    path("api/platform/otp/request", platform.platform_otp_request),
    path("api/platform/communities/signup",
         platform.platform_signup_community),
    path("api/platform/communities", platform.platform_communities),
    path("api/search", search.ai_search_proxy),
]
