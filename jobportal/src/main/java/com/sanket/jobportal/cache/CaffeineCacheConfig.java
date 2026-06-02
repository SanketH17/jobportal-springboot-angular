package com.sanket.jobportal.cache;

import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.CacheManager;
import org.springframework.cache.caffeine.CaffeineCache;
import org.springframework.cache.support.SimpleCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.Arrays;
import java.util.concurrent.TimeUnit;

@Configuration
public class CaffeineCacheConfig {

    @Value("${cache.jobs.ttl-minutes:5}")
    private int jobsCacheTtlMinutes;

    @Value("${cache.jobs.max-size:2000}")
    private int jobsCacheMaxSize;

    @Value("${cache.companies.ttl-minutes:5}")
    private int companiesCacheTtlMinutes;

    @Value("${cache.companies.max-size:100}")
    private int companiesCacheMaxSize;

    @Value("${cache.roles.ttl-days:2}")
    private int rolesCacheTtlDays;

    @Value("${cache.roles.max-size:50}")
    private int rolesCacheMaxSize;

    @Value("${cache.revoked-tokens.ttl-minutes:60}")
    private int revokedTokensTtlMinutes;

    @Value("${cache.revoked-tokens.max-size:10000}")
    private int revokedTokensMaxSize;

    @Bean
    public CacheManager caffeineCacheManager() {

        CaffeineCache jobsCache = new CaffeineCache("jobs",
                Caffeine.newBuilder()
                        .expireAfterWrite(jobsCacheTtlMinutes, TimeUnit.MINUTES)
                        .maximumSize(jobsCacheMaxSize)
                        .build());

        CaffeineCache companiesCache = new CaffeineCache("companies",
                Caffeine.newBuilder()
                        .expireAfterWrite(companiesCacheTtlMinutes, TimeUnit.MINUTES)
                        .maximumSize(companiesCacheMaxSize)
                        .build());

        CaffeineCache rolesCache = new CaffeineCache("roles",
                Caffeine.newBuilder()
                        .expireAfterWrite(rolesCacheTtlDays, TimeUnit.DAYS)
                        .maximumSize(rolesCacheMaxSize)
                        .build());

        CaffeineCache revokedTokensCache = new CaffeineCache("revokedTokens",
                Caffeine.newBuilder()
                        .expireAfterWrite(revokedTokensTtlMinutes, TimeUnit.MINUTES)
                        .maximumSize(revokedTokensMaxSize)
                        .build());

        SimpleCacheManager manager = new SimpleCacheManager();
        manager.setCaches(Arrays.asList(jobsCache, companiesCache, rolesCache, revokedTokensCache));
        return manager;
    }

}