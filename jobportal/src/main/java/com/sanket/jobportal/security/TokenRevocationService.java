package com.sanket.jobportal.security;

import lombok.RequiredArgsConstructor;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class TokenRevocationService {

    private static final String REVOKED_TOKENS_CACHE = "revokedTokens";

    private final CacheManager cacheManager;

    public void revokeToken(String token) {
        Cache cache = cacheManager.getCache(REVOKED_TOKENS_CACHE);
        if (cache != null) {
            cache.put(token, Boolean.TRUE);
        }
    }

    public boolean isTokenRevoked(String token) {
        Cache cache = cacheManager.getCache(REVOKED_TOKENS_CACHE);
        if (cache == null) {
            return false;
        }
        Boolean revoked = cache.get(token, Boolean.class);
        return Boolean.TRUE.equals(revoked);
    }
}

