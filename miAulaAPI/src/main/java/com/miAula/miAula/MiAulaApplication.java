package com.miAula.miAula;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

@EnableAsync
@EnableScheduling
@SpringBootApplication
public class MiAulaApplication {

	public static void main(String[] args) {
		SpringApplication.run(MiAulaApplication.class, args);
	}

}
