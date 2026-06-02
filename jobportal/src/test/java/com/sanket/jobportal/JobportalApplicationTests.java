package com.sanket.jobportal;

import com.sanket.jobportal.repository.CompanyRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
class JobportalApplicationTests {

	@Autowired
	private CompanyRepository companyRepository;

	@Test
	void contextLoads() {
	}

	@Test
	void sqlDataShouldBeLoadedIntoH2() {
		assertTrue(companyRepository.count() > 0, "Expected companies to be inserted from jobportal-data.sql");
	}

}
